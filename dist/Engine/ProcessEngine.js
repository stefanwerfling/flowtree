import { Logger } from '../Core/Logger/Logger.js';
import { SubWorkflowHandler } from '../Handlers/SubWorkflowHandler.js';
import { ProcessStatus } from '../Schemas/index.js';
import { WorkflowRuntime } from '../Runtime/WorkflowRuntime.js';
import { EngineException } from './EngineException.js';
import { ProcessTriggers } from './ProcessTriggers.js';
export class ProcessEngine {
    runtime;
    triggers;
    _options;
    _store;
    _queue;
    _logger;
    _spawned = new Map();
    constructor(options) {
        this._options = options;
        this._store = options.store;
        this._queue = options.queue;
        this._logger = options.logger ?? Logger.getChildLogger('ProcessEngine');
        this.runtime = new WorkflowRuntime({
            ...options.runtime,
            persistentChildren: true,
            loadWorkflow: async (id, version) => this._ensureLoaded(id, version),
            onSpawn: (child) => {
                const key = child.rootId ?? child.id;
                const list = this._spawned.get(key) ?? [];
                list.push(child);
                this._spawned.set(key, list);
            }
        });
        this.triggers = new ProcessTriggers(async (workflowId, create) => this.start(workflowId, create), this._logger, options.runtime?.now ?? Date.now);
    }
    async deploy(definition) {
        const wf = this.runtime.loadDefinition(definition);
        await this._store.saveDefinition(definition);
        this.triggers.register(definition);
        return wf;
    }
    async start(workflowId, options = {}) {
        await this._ensureLoaded(workflowId, options.version);
        const state = this.runtime.create(workflowId, options);
        await this._store.save(state);
        await this._queue.enqueue({ processId: state.id, reason: 'start' });
        return state;
    }
    async get(id) {
        return this._store.load(id);
    }
    async resume(processId, event, data, tokenId) {
        const count = await this._mutate(processId, (state) => this.runtime.resume(state, event, data, tokenId));
        if (count > 0) {
            await this._queue.enqueue({ processId: processId, reason: 'resume' });
        }
        return count;
    }
    async retry(processId, tokenId) {
        const count = await this._mutate(processId, (state) => this.runtime.retry(state, tokenId));
        if (count > 0) {
            await this._queue.enqueue({ processId: processId, reason: 'retry' });
        }
        return count;
    }
    async moveTo(processId, tokenId, entryId) {
        await this._mutate(processId, (state) => this.runtime.moveTo(state, tokenId, entryId));
        await this._queue.enqueue({ processId: processId, reason: 'retry' });
    }
    async cancel(processId, tokenId) {
        const state = await this._mutate(processId, (s) => {
            this.runtime.cancel(s, tokenId);
            return s;
        });
        await this._notifyParent(state);
    }
    async adopt(processId, version, mapping = {}, check = false) {
        const stored = await this._store.load(processId);
        if (stored === null) {
            throw new EngineException(`Unknown process "${processId}"`, EngineException.UNKNOWN_PROCESS);
        }
        await this._ensureLoaded(stored.workflow, stored.version);
        await this._ensureLoaded(stored.workflow, version);
        const target = this.runtime.get(stored.workflow, version);
        if (check) {
            return this.runtime.adoptCheck(stored, target, mapping);
        }
        const report = await this._mutate(processId, (state) => this.runtime.adopt(state, target, mapping));
        if (report.ok) {
            await this._queue.enqueue({ processId: processId, reason: 'retry' });
        }
        return report;
    }
    async complete(result) {
        const processId = result?.process;
        if (typeof processId !== 'string') {
            throw new EngineException('Remote step result without process id', EngineException.INVALID);
        }
        const ok = await this._mutate(processId, (state) => this.runtime.complete(state, result));
        if (ok) {
            await this._queue.enqueue({ processId: processId, reason: 'remote-result' });
        }
        return ok;
    }
    async tick(now = (this._options.runtime?.now ?? Date.now)(), filter = {}) {
        let count = 0;
        for await (const state of this._store.find({ ...filter, dueBefore: now, status: [ProcessStatus.new, ProcessStatus.waiting] })) {
            await this._queue.enqueue({ processId: state.id, reason: 'wake' });
            count++;
        }
        return count;
    }
    async listen(options = {}) {
        return this._queue.consume(async (job) => {
            await this.runJob(job);
        }, options);
    }
    async runJob(job) {
        const lease = await this._store.lease(job.processId, this._options.leaseMs ?? 30_000);
        if (lease === null) {
            await this._queue.enqueue(job, { delayMs: this._options.retryDelayMs ?? 25 });
            return null;
        }
        let state;
        let before;
        try {
            state = await this._store.load(job.processId);
            if (state === null || state.status === ProcessStatus.ended || state.status === ProcessStatus.aborted) {
                return state;
            }
            await this._ensureLoaded(state.workflow, state.version);
            before = state.status;
            if (state.autoAdopt) {
                await this._ensureLoaded(state.workflow);
            }
            try {
                await this.runtime.run(state, undefined, this._options.run ?? {});
            }
            finally {
                await this._store.save(state);
                await this._storeChildren(state);
            }
        }
        finally {
            await lease.release();
        }
        await this._notifyParent(state);
        if (state !== null && before !== undefined && before !== ProcessStatus.failed && state.status === ProcessStatus.failed) {
            await this.triggers.failed(state);
        }
        return state;
    }
    async _mutate(processId, change) {
        const lease = await this._lease(processId);
        try {
            const state = await this._store.load(processId);
            if (state === null) {
                throw new EngineException(`Unknown process "${processId}"`, EngineException.UNKNOWN_PROCESS);
            }
            await this._ensureLoaded(state.workflow, state.version);
            const result = change(state);
            await this._store.save(state);
            return result;
        }
        finally {
            await lease.release();
        }
    }
    async _lease(processId) {
        const ttl = this._options.leaseMs ?? 30_000;
        const delay = this._options.retryDelayMs ?? 25;
        for (let waited = 0; waited <= ttl; waited += delay) {
            const lease = await this._store.lease(processId, ttl);
            if (lease !== null) {
                return lease;
            }
            await ProcessEngine._sleep(delay);
        }
        throw new EngineException(`Process "${processId}" is busy`, EngineException.BUSY);
    }
    async _storeChildren(state) {
        const key = state.rootId ?? state.id;
        const children = this._spawned.get(key) ?? [];
        this._spawned.delete(key);
        for (const child of children) {
            await this._store.save(child);
            if (child.status === ProcessStatus.waiting && child.wakeAt !== null) {
                await this._queue.enqueue({ processId: child.id, reason: 'child' }, { delayMs: Math.max(0, child.wakeAt - Date.now()) });
            }
        }
    }
    async _notifyParent(state) {
        if (state?.parentId === null || state?.parentId === undefined ||
            (state.status !== ProcessStatus.ended && state.status !== ProcessStatus.failed && state.status !== ProcessStatus.aborted)) {
            return;
        }
        const stop = state.tokens.find((t) => t.stop !== null)?.stop;
        const outcome = { id: state.id, status: state.status, result: state.result };
        if (state.outcome !== undefined) {
            outcome.outcome = state.outcome;
        }
        if (stop !== undefined && stop !== null) {
            outcome.message = `${stop.reason}${stop.message === undefined ? '' : ` ${stop.message}`}`;
        }
        try {
            await this.resume(state.parentId, SubWorkflowHandler.event(state.id), { [SubWorkflowHandler.PARAM]: outcome });
        }
        catch (e) {
            this._logger.warning(`parent ${state.parentId} of ${state.id} not resumed: ${String(e)}`);
        }
    }
    async _ensureLoaded(id, version) {
        if (version !== undefined && this.runtime.get(id, version) !== null) {
            return;
        }
        const def = await this._store.loadDefinition(id, version);
        if (def === null) {
            if (this.runtime.get(id, version) !== null) {
                return;
            }
            throw new EngineException(`Workflow "${id}" version ${version ?? 'latest'} is not deployed`, EngineException.UNKNOWN_WORKFLOW);
        }
        const loaded = this.runtime.get(def.id, def.version);
        if (loaded === null) {
            this.runtime.loadDefinition(def);
        }
    }
    static async _sleep(ms) {
        await new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }
}
//# sourceMappingURL=ProcessEngine.js.map