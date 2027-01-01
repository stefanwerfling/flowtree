// New: scheduler that keeps processes in a store and moves them on via a queue
import {Logger} from '../Core/Logger/Logger.js';
import {SubWorkflowHandler} from '../Handlers/SubWorkflowHandler.js';
import {ProcessStatus, type ProcessState, type WorkflowDefinition} from '../Schemas/index.js';
import type {Consumer, ExecutionJob, ExecutionQueue} from '../Spi/ExecutionQueue.js';
import type {Lease, ProcessFilter, ProcessStore} from '../Spi/ProcessStore.js';
import type {AdoptReport, CreateOptions, RunOptions, RuntimeOptions} from '../Runtime/RuntimeOptions.js';
import type {CompiledWorkflow} from '../Runtime/CompiledWorkflow.js';
import type {Params} from '../Runtime/Params.js';
import {WorkflowRuntime} from '../Runtime/WorkflowRuntime.js';
import {EngineException} from './EngineException.js';
import {ProcessTriggers} from './ProcessTriggers.js';

/**
 * Options of ProcessEngine.
 */
export type ProcessEngineOptions = {
    store: ProcessStore;
    queue: ExecutionQueue;

    /**
     * Options of the runtime the engine creates (onSpawn and persistentChildren are set by the engine).
     */
    runtime?: Omit<RuntimeOptions, 'onSpawn' | 'persistentChildren'>;

    /**
     * Options of every run.
     */
    run?: RunOptions;

    /**
     * Lease time per job, default 30 s.
     */
    leaseMs?: number;

    /**
     * Wait between lease attempts, default 25 ms; a job whose process is leased is enqueued again after it.
     */
    retryDelayMs?: number;
    logger?: Logger;
};

/**
 * ProcessEngine - the scheduler of FlowTree: processes live in a ProcessStore, jobs in an ExecutionQueue, the
 * WorkflowRuntime moves them on. Every change of a process happens under a lease (one runner per process).
 *
 * - deploy() stores and loads a definition (call it for all workflows at startup; older versions are loaded from the
 *   store when a process needs them)
 * - start() creates + stores a process and enqueues it; listen() consumes the queue
 * - resume() / retry() / moveTo() / cancel() / adopt() change a stored process (UI, API, events)
 * - complete() takes remote step results (RemoteExecutor.execute())
 * - tick() enqueues all processes whose wakeAt is due (waits, retries, join timeouts, per-run guards); call it
 *   periodically (cron, interval)
 * - children (SubWorkflow, cross-workflow edges) are stored; a parent waiting for a child is resumed when the child
 *   ends, fails or is cancelled
 */
export class ProcessEngine {

    public readonly runtime: WorkflowRuntime;

    /**
     * Trigger entries (Schedule, ErrorTrigger) of the deployed workflows: call triggers.tick() regularly for the
     * schedules; failures start the ErrorTriggers by themselves. A host that loads definitions from the store
     * registers them with triggers.register().
     */
    public readonly triggers: ProcessTriggers;

    protected _options: ProcessEngineOptions;

    protected _store: ProcessStore;

    protected _queue: ExecutionQueue;

    protected _logger: Logger;

    /**
     * Spawned child processes not yet stored, by root process id.
     */
    protected _spawned: Map<string, ProcessState[]> = new Map<string, ProcessState[]>();

    /**
     * Constructor.
     * @param {ProcessEngineOptions} options
     */
    public constructor(options: ProcessEngineOptions) {
        this._options = options;
        this._store = options.store;
        this._queue = options.queue;
        this._logger = options.logger ?? Logger.getChildLogger('ProcessEngine');
        this.runtime = new WorkflowRuntime({
            ...options.runtime,
            persistentChildren: true,
            loadWorkflow: async(id: string, version?: number): Promise<void> => this._ensureLoaded(id, version),
            onSpawn: (child: ProcessState): void => {
                const key = child.rootId ?? child.id;
                const list = this._spawned.get(key) ?? [];

                list.push(child);
                this._spawned.set(key, list);
            }
        });
        this.triggers = new ProcessTriggers(
            async(workflowId: string, create: CreateOptions): Promise<ProcessState> => this.start(workflowId, create),
            this._logger,
            options.runtime?.now ?? Date.now
        );
    }

    /**
     * Store and load a definition (compile errors throw CompileException, nothing is stored then).
     * @param {WorkflowDefinition} definition
     * @returns {Promise<CompiledWorkflow>}
     */
    public async deploy(definition: WorkflowDefinition): Promise<CompiledWorkflow> {
        const wf = this.runtime.loadDefinition(definition);

        await this._store.saveDefinition(definition);
        this.triggers.register(definition);

        return wf;
    }

    /**
     * Create, store and enqueue a process.
     * @param {string} workflowId
     * @param {CreateOptions} options
     * @returns {Promise<ProcessState>} the stored state (copy)
     */
    public async start(workflowId: string, options: CreateOptions = {}): Promise<ProcessState> {
        await this._ensureLoaded(workflowId, options.version);

        const state = this.runtime.create(workflowId, options);

        await this._store.save(state);
        await this._queue.enqueue({processId: state.id, reason: 'start'});

        return state;
    }

    /**
     * Stored process.
     * @param {string} id
     * @returns {Promise<ProcessState|null>}
     */
    public async get(id: string): Promise<ProcessState | null> {
        return this._store.load(id);
    }

    /**
     * Event for waiting tokens; enqueues the process if a token was resumed.
     * @param {string} processId
     * @param {string} event
     * @param {Params} data
     * @param {string} tokenId
     * @returns {Promise<number>} resumed tokens
     */
    public async resume(processId: string, event: string, data?: Params, tokenId?: string): Promise<number> {
        const count = await this._mutate(processId, (state: ProcessState): number => this.runtime.resume(state, event, data, tokenId));

        if (count > 0) {
            await this._queue.enqueue({processId: processId, reason: 'resume'});
        }

        return count;
    }

    /**
     * Retry stopped tokens and enqueue.
     * @param {string} processId
     * @param {string} tokenId
     * @returns {Promise<number>}
     */
    public async retry(processId: string, tokenId?: string): Promise<number> {
        const count = await this._mutate(processId, (state: ProcessState): number => this.runtime.retry(state, tokenId));

        if (count > 0) {
            await this._queue.enqueue({processId: processId, reason: 'retry'});
        }

        return count;
    }

    /**
     * Move a token and enqueue.
     * @param {string} processId
     * @param {string} tokenId
     * @param {string} entryId
     */
    public async moveTo(processId: string, tokenId: string, entryId: string): Promise<void> {
        await this._mutate(processId, (state: ProcessState): void => this.runtime.moveTo(state, tokenId, entryId));
        await this._queue.enqueue({processId: processId, reason: 'retry'});
    }

    /**
     * Cancel a token or the process (a cancelled child resumes its waiting parent).
     * @param {string} processId
     * @param {string} tokenId
     */
    public async cancel(processId: string, tokenId?: string): Promise<void> {
        const state = await this._mutate(processId, (s: ProcessState): ProcessState => {
            this.runtime.cancel(s, tokenId);
            return s;
        });

        await this._notifyParent(state);
    }

    /**
     * Adopt a stored version ("Übernehmen", A2); enqueues the process when applied.
     * @param {string} processId
     * @param {number} version
     * @param {Record<string, string>} mapping
     * @param {boolean} check only adoptCheck()
     * @returns {Promise<AdoptReport>}
     */
    public async adopt(processId: string, version: number, mapping: Record<string, string> = {}, check: boolean = false): Promise<AdoptReport> {
        const stored = await this._store.load(processId);

        if (stored === null) {
            throw new EngineException(`Unknown process "${processId}"`, EngineException.UNKNOWN_PROCESS);
        }

        await this._ensureLoaded(stored.workflow, stored.version);
        await this._ensureLoaded(stored.workflow, version);

        const target = this.runtime.get(stored.workflow, version) as CompiledWorkflow;

        if (check) {
            return this.runtime.adoptCheck(stored, target, mapping);
        }

        const report = await this._mutate(processId, (state: ProcessState): AdoptReport => this.runtime.adopt(state, target, mapping));

        if (report.ok) {
            await this._queue.enqueue({processId: processId, reason: 'retry'});
        }

        return report;
    }

    /**
     * Result of a remote step (from RemoteExecutor.execute()); enqueues the process.
     * @param {unknown} result RemoteStepResult
     * @returns {Promise<boolean>} false for a late / unknown answer
     */
    public async complete(result: unknown): Promise<boolean> {
        const processId = (result as {process?: unknown;} | null)?.process;

        if (typeof processId !== 'string') {
            throw new EngineException('Remote step result without process id', EngineException.INVALID);
        }

        const ok = await this._mutate(processId, (state: ProcessState): boolean => this.runtime.complete(state, result));

        if (ok) {
            await this._queue.enqueue({processId: processId, reason: 'remote-result'});
        }

        return ok;
    }

    /**
     * Enqueue all due processes.
     * @param {number} now Unix ms, default the runtime clock
     * @param {ProcessFilter} filter further conditions (tenant, workflow ...)
     * @returns {Promise<number>} enqueued processes
     */
    public async tick(now: number = (this._options.runtime?.now ?? Date.now)(), filter: ProcessFilter = {}): Promise<number> {
        let count = 0;

        for await (const state of this._store.find({...filter, dueBefore: now, status: [ProcessStatus.new, ProcessStatus.waiting]})) {
            await this._queue.enqueue({processId: state.id, reason: 'wake'});
            count++;
        }

        return count;
    }

    /**
     * Consume the queue.
     * @param {object} options
     * @returns {Promise<Consumer>}
     */
    public async listen(options: {concurrency?: number;} = {}): Promise<Consumer> {
        return this._queue.consume(async(job: ExecutionJob): Promise<void> => {
            await this.runJob(job);
        }, options);
    }

    /**
     * Run one job: lease, load, run, store, store children, notify the parent.
     * @param {ExecutionJob} job
     * @returns {Promise<ProcessState|null>} the stored state, null if the process is gone or leased (job enqueued again)
     */
    public async runJob(job: ExecutionJob): Promise<ProcessState | null> {
        const lease = await this._store.lease(job.processId, this._options.leaseMs ?? 30_000);

        if (lease === null) {
            await this._queue.enqueue(job, {delayMs: this._options.retryDelayMs ?? 25});
            return null;
        }

        let state: ProcessState | null;
        // status before the run: set once the process runs
        let before: ProcessStatus | undefined;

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
            } finally {
                await this._store.save(state);
                await this._storeChildren(state);
            }
        } finally {
            await lease.release();
        }

        await this._notifyParent(state);

        // a process that failed in this run starts the ErrorTriggers
        if (state !== null && before !== undefined && before !== ProcessStatus.failed && state.status === ProcessStatus.failed) {
            await this.triggers.failed(state);
        }

        return state;
    }

    /**
     * Change a stored process under a lease.
     * @param {string} processId
     * @param {Function} change
     * @returns {Promise<T>}
     */
    protected async _mutate<T>(processId: string, change: (state: ProcessState) => T): Promise<T> {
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
        } finally {
            await lease.release();
        }
    }

    /**
     * Wait for a lease (up to leaseMs).
     * @param {string} processId
     * @returns {Promise<Lease>}
     */
    protected async _lease(processId: string): Promise<Lease> {
        const ttl = this._options.leaseMs ?? 30_000;
        const delay = this._options.retryDelayMs ?? 25;

        for (let waited = 0; waited <= ttl; waited += delay) {
            // eslint-disable-next-line no-await-in-loop -- polling a lease
            const lease = await this._store.lease(processId, ttl);

            if (lease !== null) {
                return lease;
            }

            // eslint-disable-next-line no-await-in-loop -- polling a lease
            await ProcessEngine._sleep(delay);
        }

        throw new EngineException(`Process "${processId}" is busy`, EngineException.BUSY);
    }

    /**
     * Store the children spawned in a run (and their children).
     * @param {ProcessState} state
     */
    protected async _storeChildren(state: ProcessState): Promise<void> {
        const key = state.rootId ?? state.id;
        const children = this._spawned.get(key) ?? [];

        this._spawned.delete(key);

        for (const child of children) {
            // eslint-disable-next-line no-await-in-loop -- keep the order (parents before children)
            await this._store.save(child);

            if (child.status === ProcessStatus.waiting && child.wakeAt !== null) {
                // eslint-disable-next-line no-await-in-loop -- see above
                await this._queue.enqueue({processId: child.id, reason: 'child'}, {delayMs: Math.max(0, child.wakeAt - Date.now())});
            }
        }
    }

    /**
     * Resume a parent that waits for this (ended / failed / aborted) process.
     * @param {ProcessState|null} state
     */
    protected async _notifyParent(state: ProcessState | null): Promise<void> {
        if (state?.parentId === null || state?.parentId === undefined ||
            (state.status !== ProcessStatus.ended && state.status !== ProcessStatus.failed && state.status !== ProcessStatus.aborted)) {
            return;
        }

        const stop = state.tokens.find((t: ProcessState['tokens'][number]): boolean => t.stop !== null)?.stop;
        const outcome: Record<string, unknown> = {id: state.id, status: state.status, result: state.result};

        if (state.outcome !== undefined) {
            outcome.outcome = state.outcome;
        }

        if (stop !== undefined && stop !== null) {
            outcome.message = `${stop.reason}${stop.message === undefined ? '' : ` ${stop.message}`}`;
        }

        try {
            await this.resume(state.parentId, SubWorkflowHandler.event(state.id), {[SubWorkflowHandler.PARAM]: outcome});
        } catch (e) {
            this._logger.warning(`parent ${state.parentId} of ${state.id} not resumed: ${String(e)}`);
        }
    }

    /**
     * Load a workflow version from the store if the runtime does not have it.
     * @param {string} id
     * @param {number} version latest without
     */
    protected async _ensureLoaded(id: string, version?: number): Promise<void> {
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

    /**
     * Sleep.
     * @param {number} ms
     * @returns {Promise<void>}
     */
    protected static async _sleep(ms: number): Promise<void> {
        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, ms);
        });
    }

}