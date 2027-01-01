import { Logger } from '../Core/Logger/Logger.js';
import { BasicHandlers } from '../Handlers/BasicHandlers.js';
import { Protocol } from '../Protocol/Protocol.js';
import { StepResultCodec } from '../Protocol/StepResultCodec.js';
import { EntryBreakpoint, EntryOnError, ProcessStatus, SchemaRemoteStepResult, StopReason, TokenStatus } from '../Schemas/index.js';
import { CredentialAccessor } from './CredentialAccessor.js';
import { EntryHandlerRegistry } from './EntryHandlerRegistry.js';
import { GlobalData } from './GlobalData.js';
import { RuntimeLimits } from './RuntimeLimits.js';
import { Ports } from './Ports.js';
import { RuntimeException } from './RuntimeException.js';
import { WorkflowCompiler } from './WorkflowCompiler.js';
const AUTO_RESUME = new Set(['maxSteps', 'maxRunTime', 'signal']);
export class WorkflowRuntime {
    handlers;
    _options;
    _now;
    _newId;
    _tokenId;
    static _NEVER = new AbortController().signal;
    static CLOCK_EVERY = 16;
    static TRACE_LIMIT = 1000;
    _logger;
    _router;
    _nodeId;
    _workflows = new Map();
    _running = new WeakSet();
    constructor(options = {}) {
        this._options = options;
        this.handlers = options.handlers ?? BasicHandlers.register(new EntryHandlerRegistry());
        this._now = options.now ?? Date.now;
        this._newId = options.idGenerator ?? (() => globalThis.crypto.randomUUID());
        if (options.idGenerator === undefined) {
            const prefix = globalThis.crypto.randomUUID();
            let seq = 0;
            this._tokenId = () => `${prefix}.${(++seq).toString(36)}`;
        }
        else {
            this._tokenId = this._newId;
        }
        this._logger = options.logger ?? Logger.getChildLogger('WorkflowRuntime');
        this._router = options.router ?? null;
        this._nodeId = options.nodeId ?? 'local';
    }
    load(wf) {
        const entries = wf.entries.map((c, index) => {
            const handler = this.handlers.get(c.type, c.typeVersion);
            if (handler === null && this._router === null) {
                throw new RuntimeException(`No handler for "${c.type}" version ${c.typeVersion} (and no router for remote execution)`, RuntimeException.UNKNOWN_HANDLER);
            }
            const step = {
                workflow: wf.id,
                entry: c.id,
                type: c.type,
                typeVersion: c.typeVersion,
                credentials: Object.values(c.credentials),
                placement: c.settings.placement ?? null,
                local: handler !== null
            };
            return {
                index: index,
                c: c,
                handler: handler,
                step: step,
                info: { workflow: wf.id, id: c.id, type: c.type, typeVersion: c.typeVersion, name: c.name },
                noCredentials: Object.keys(c.credentials).length === 0 ?
                    new CredentialAccessor({}, null, { node: this._nodeId, tenant: null, process: '', workflow: wf.id, entry: c.id }) :
                    null,
                out: new Map(Object.entries(c.out))
            };
        });
        const versions = this._workflows.get(wf.id) ?? new Map();
        versions.set(wf.version, {
            wf: wf,
            entries: entries,
            byId: new Map(entries.map((e) => [e.c.id, e]))
        });
        this._workflows.set(wf.id, versions);
    }
    loadDefinition(definition) {
        const wf = WorkflowCompiler.assert(definition, this.handlers, this._options.capabilities === undefined ? {} : { capabilities: this._options.capabilities });
        this.load(wf);
        return wf;
    }
    unload(id, version) {
        if (version === undefined) {
            this._workflows.delete(id);
            return;
        }
        this._workflows.get(id)?.delete(version);
    }
    get(id, version) {
        return this._loaded(id, version)?.wf ?? null;
    }
    create(workflowId, options = {}) {
        const lw = this._loaded(workflowId, options.version);
        if (lw === null) {
            throw new RuntimeException(`Workflow "${workflowId}" (version ${options.version ?? 'latest'}) is not loaded`, RuntimeException.UNKNOWN_WORKFLOW);
        }
        const start = options.start === undefined ? lw.entries[lw.wf.starts[0]] : lw.byId.get(options.start);
        if (start === undefined) {
            throw new RuntimeException(`Entry "${options.start ?? ''}" not in workflow "${workflowId}"`, RuntimeException.UNKNOWN_ENTRY);
        }
        const id = options.id ?? this._newId();
        const now = this._now();
        return {
            format: 2,
            id: id,
            revision: 0,
            workflow: lw.wf.id,
            version: lw.wf.version,
            hash: lw.wf.hash,
            autoAdopt: lw.wf.autoAdopt,
            status: ProcessStatus.new,
            parentId: options.parentId ?? null,
            rootId: options.rootId ?? null,
            owner: this._options.nodeId ?? null,
            tenant: options.tenant ?? null,
            triggerSource: options.triggerSource ?? null,
            meta: { ...options.meta ?? {} },
            global: { ...options.global ?? {} },
            tokens: [this._newToken(start.c.id, start.c.inputs[0] ?? Ports.IN, { ...options.params ?? {} }, [])],
            joins: {},
            stats: { steps: 0, stepsTotal: 0, runTime: 0, workTime: 0, began: null, ended: null },
            result: null,
            wakeAt: now
        };
    }
    async run(state, params, options = {}) {
        const r = this._begin(state, params, options, false);
        try {
            const gen = this._loop(r);
            let it = gen.next();
            while (it.done !== true) {
                try {
                    const value = await it.value;
                    it = gen.next(value);
                }
                catch (e) {
                    it = gen.throw(e);
                }
            }
        }
        finally {
            this._finish(r);
        }
        await this._dispatch(r);
        for (const child of r.spawned) {
            await this.run(child, undefined, this._childOptions(r));
            this._options.onSpawn?.(child, state);
        }
        this._throwOnError(r);
        return state;
    }
    runSync(state, params, options = {}) {
        const r = this._begin(state, params, options, true);
        try {
            this._loop(r).next();
        }
        finally {
            this._finish(r);
        }
        this._dispatch(r).catch((e) => this._logger.severe(`remote dispatch failed: ${String(e)}`));
        for (const child of r.spawned) {
            this.runSync(child, undefined, this._childOptions(r));
            this._options.onSpawn?.(child, state);
        }
        this._throwOnError(r);
        return state;
    }
    resume(state, event, data, tokenId) {
        this._assertIdle(state);
        let count = 0;
        for (const token of state.tokens) {
            if (token.stop?.reason !== StopReason.wait || token.wait?.event !== event || (tokenId !== undefined && token.id !== tokenId)) {
                continue;
            }
            token.params = { ...token.params, ...data ?? {} };
            token.status = TokenStatus.ready;
            token.stop = null;
            token.wait = { ...token.wait, until: null, event: null };
            count++;
        }
        this._refresh(state);
        return count;
    }
    retry(state, tokenId) {
        this._assertIdle(state);
        let count = 0;
        for (const token of state.tokens) {
            if (token.status !== TokenStatus.stopped || (tokenId !== undefined && token.id !== tokenId)) {
                continue;
            }
            const reason = token.stop?.reason;
            if (reason === StopReason.breakpoint) {
                token.breakpointPassed = true;
            }
            this._dropRemote(token);
            if (reason === StopReason.wait && token.wait !== null) {
                token.wait = { ...token.wait, until: null, event: null };
            }
            else {
                token.wait = null;
                token.attempt = 0;
            }
            token.status = TokenStatus.ready;
            token.stop = null;
            count++;
        }
        if (tokenId !== undefined && count === 0) {
            throw new RuntimeException(`No stopped token "${tokenId}"`, RuntimeException.UNKNOWN_TOKEN);
        }
        this._refresh(state);
        return count;
    }
    moveTo(state, tokenId, entryId) {
        this._assertIdle(state);
        const token = state.tokens.find((t) => t.id === tokenId);
        if (token === undefined) {
            throw new RuntimeException(`Unknown token "${tokenId}"`, RuntimeException.UNKNOWN_TOKEN);
        }
        const entry = this._loaded(state.workflow, state.version)?.byId.get(entryId);
        if (entry === undefined) {
            throw new RuntimeException(`Entry "${entryId}" not in workflow "${state.workflow}" version ${state.version}`, RuntimeException.UNKNOWN_ENTRY);
        }
        this._dropRemote(token);
        token.entry = entryId;
        token.port = entry.c.inputs[0] ?? Ports.IN;
        token.status = TokenStatus.ready;
        token.stop = null;
        token.wait = null;
        token.attempt = 0;
        token.breakpointPassed = false;
        this._refresh(state);
    }
    complete(state, data) {
        this._assertIdle(state);
        const result = Protocol.assert(SchemaRemoteStepResult, data, 'remote step result');
        const token = state.tokens.find((t) => t.id === result.token && t.remote?.request === result.request);
        if (token === undefined || token.remote === null || token.stop?.reason !== StopReason.remote) {
            return false;
        }
        token.remote.result = result;
        token.status = TokenStatus.ready;
        token.stop = null;
        this._refresh(state);
        return true;
    }
    cancel(state, tokenId) {
        this._assertIdle(state);
        for (const token of state.tokens) {
            if (token.remote !== null && (tokenId === undefined || token.id === tokenId)) {
                this._options.remote?.cancel?.(token.remote.node, token.remote.request).catch((e) => this._logger.warning(`remote cancel failed: ${String(e)}`));
            }
        }
        if (tokenId === undefined) {
            state.tokens = [];
            state.joins = {};
            state.status = ProcessStatus.aborted;
            state.stats.ended = this._now();
            state.wakeAt = null;
            return;
        }
        const before = state.tokens.length;
        state.tokens = state.tokens.filter((t) => t.id !== tokenId);
        if (state.tokens.length === before) {
            throw new RuntimeException(`Unknown token "${tokenId}"`, RuntimeException.UNKNOWN_TOKEN);
        }
        this._refresh(state);
    }
    adoptCheck(state, target, mapping = {}) {
        const next = this._loadedOrLoad(target);
        const prev = this._loaded(state.workflow, state.version);
        const tokens = [];
        const migrations = [];
        const seen = new Set();
        const resolve = (entry) => next.byId.get(mapping[entry] ?? entry) ?? null;
        const migration = (entry, le) => {
            const old = prev?.byId.get(entry);
            if (old !== undefined && old.c.typeVersion !== le.c.typeVersion && !seen.has(le.c.id)) {
                seen.add(le.c.id);
                migrations.push({ entry: le.c.id, fromVersion: old.c.typeVersion, toVersion: le.c.typeVersion });
            }
        };
        for (const token of state.tokens) {
            const le = resolve(token.entry);
            const report = { token: token.id, entry: token.entry, target: le?.c.id ?? null };
            if (le === null) {
                report.reason = 'missing';
            }
            else {
                if (!le.c.inputs.includes(token.port)) {
                    report.reason = 'port-changed';
                }
                migration(token.entry, le);
            }
            tokens.push(report);
        }
        for (const [key, js] of Object.entries(state.joins)) {
            const le = resolve(js.entry);
            const report = { token: key, entry: js.entry, target: le?.c.id ?? null };
            if (le === null) {
                report.reason = 'missing';
            }
            else if (le.handler?.join === undefined) {
                report.reason = 'join-changed';
            }
            tokens.push(report);
        }
        return {
            ok: tokens.every((t) => t.reason === undefined || t.reason === 'port-changed'),
            from: state.version,
            to: target.version,
            tokens: tokens,
            migrations: migrations
        };
    }
    adopt(state, target, mapping = {}) {
        this._assertIdle(state);
        return this._adopt(state, target, mapping, false);
    }
    _begin(state, params, opts, sync) {
        this._assertIdle(state);
        const lw = this._workflowFor(state);
        const now = this._now();
        const limits = RuntimeLimits.merge(this._options.limits, lw.wf.limits, opts.limits);
        const traceMode = opts.trace ?? lw.wf.trace;
        let trace = null;
        if (traceMode !== false) {
            state.trace ??= [];
            trace = state.trace;
        }
        this._running.add(state);
        state.status = ProcessStatus.running;
        state.stats.began ??= now;
        state.stats.steps = 0;
        const r = {
            state: state,
            lw: lw,
            limits: limits,
            opts: opts,
            sync: sync,
            stack: [],
            removed: new Set(),
            began: now,
            now: now,
            clockSteps: 0,
            steps: 0,
            global: new GlobalData(state.global),
            trace: trace,
            traceParams: traceMode === 'params',
            hasError: false,
            error: undefined,
            spawned: [],
            dispatch: [],
            halt: false,
            joins: new Map()
        };
        const ready = [];
        for (const token of state.tokens) {
            if (this._due(token, now)) {
                if (token.stop?.reason === StopReason.wait && token.wait !== null && token.wait.event !== null && token.wait.timeoutPort !== null) {
                    token.wait = { ...token.wait, port: token.wait.timeoutPort };
                }
                token.status = TokenStatus.ready;
                token.stop = null;
            }
            if (token.status === TokenStatus.ready) {
                if (params !== undefined) {
                    token.params = opts.merge === 'stored-wins' ? { ...params, ...token.params } : { ...token.params, ...params };
                }
                ready.push(token);
            }
        }
        for (const [key, js] of Object.entries(state.joins)) {
            const le = lw.byId.get(js.entry);
            if (js.done || js.deadline === null || js.deadline > now || le?.handler?.join === undefined) {
                continue;
            }
            const decision = le.handler.join({ arrived: js.arrived, received: js.received, count: js.count, timedOut: true, now: now }, le.c.config);
            if (decision.kind === 'wait') {
                js.deadline = null;
            }
            else {
                ready.push(...this._joinDecide(r, key, js, le, decision));
            }
        }
        this._schedule(r, ready);
        return r;
    }
    *_loop(r) {
        while (r.stack.length > 0 && !r.halt) {
            const token = r.stack.pop();
            if (r.removed.has(token) || token.status !== TokenStatus.ready) {
                continue;
            }
            if (++r.clockSteps >= WorkflowRuntime.CLOCK_EVERY || r.trace !== null) {
                r.now = this._now();
                r.clockSteps = 0;
            }
            const t0 = r.now;
            const guard = this._guard(r, t0);
            if (guard !== null) {
                r.stack.push(token);
                for (const t of r.stack) {
                    if (!r.removed.has(t) && t.status === TokenStatus.ready) {
                        this._stop(r, t, guard[0], guard[1]);
                    }
                }
                break;
            }
            const le = r.lw.byId.get(token.entry);
            if (le === undefined) {
                this._stop(r, token, StopReason['node-missing'], `entry "${token.entry}" not in workflow "${r.lw.wf.id}" version ${r.lw.wf.version}`);
                continue;
            }
            if (token.remote !== null && token.remote.result === undefined) {
                const { node } = token.remote;
                this._dropRemote(token);
                r.steps++;
                this._fail(r, token, le, Object.assign(new Error(`remote step on node "${node}" got no result in time`), { code: 'REMOTE_TIMEOUT' }), t0);
                continue;
            }
            if (token.remote?.result !== undefined) {
                const remote = token.remote.result;
                token.remote = null;
                r.steps++;
                this._applyRemote(r, token, le, remote, t0);
                continue;
            }
            let resumed = null;
            if (token.wait !== null) {
                const { port } = token.wait;
                resumed = token.wait;
                token.wait = null;
                if (port !== null) {
                    r.steps++;
                    this._schedule(r, this._after(r, le, this._emit(r, token, le, [{ port: port }], false, 'resume', t0)));
                    continue;
                }
            }
            if (le.c.settings.breakpoint === EntryBreakpoint.before && !token.breakpointPassed) {
                this._stop(r, token, StopReason.breakpoint, `before "${le.c.id}"`);
                continue;
            }
            const { deadline } = le.c.settings;
            if (deadline !== undefined && t0 > deadline * 1000 && le.out.has(Ports.TIMEOUT)) {
                r.steps++;
                this._schedule(r, this._after(r, le, this._emit(r, token, le, [{ port: Ports.TIMEOUT }], false, 'timeout', t0)));
                continue;
            }
            if (this._router !== null && le.handler?.ownerOnly !== true) {
                const decision = this._router.route(le.step, { process: r.state.id, tenant: r.state.tenant });
                if (decision.target === 'none') {
                    this._stop(r, token, StopReason['node-missing'], decision.reason);
                    continue;
                }
                if (decision.target === 'node' && decision.node !== this._nodeId) {
                    const remote = this._options.remote;
                    const request = this._remoteRequest(r, token, le);
                    r.steps++;
                    if (remote?.call !== undefined && !r.sync) {
                        let answer;
                        try {
                            answer = (yield remote.call(decision.node, request));
                            this._clockStale(r);
                        }
                        catch (e) {
                            this._fail(r, token, le, e, t0);
                            continue;
                        }
                        this._applyRemote(r, token, le, answer, t0);
                        continue;
                    }
                    if (remote?.execute === undefined) {
                        r.steps--;
                        this._stop(r, token, StopReason['node-missing'], `step routed to node "${decision.node}" but no remote executor${r.sync && remote?.call !== undefined ? ' for runSync() (call needs run())' : ''}`);
                        continue;
                    }
                    token.remote = { node: decision.node, request: request.request };
                    const timeout = le.c.settings.timeout === undefined ? this._options.remoteTimeoutMs : le.c.settings.timeout + (this._options.remoteGraceMs ?? 10_000);
                    if (timeout !== undefined) {
                        token.remote.deadline = t0 + timeout;
                    }
                    this._stop(r, token, StopReason.remote, `node "${decision.node}"`);
                    r.dispatch.push({ node: decision.node, request: request });
                    continue;
                }
            }
            if (le.handler === null) {
                this._stop(r, token, StopReason['node-missing'], `no handler "${le.c.type}" version ${le.c.typeVersion} on node "${this._nodeId}"`);
                continue;
            }
            r.steps++;
            let result;
            let failed = false;
            let error;
            const ctx = this._context(r, token, le, resumed);
            try {
                result = le.handler.run(ctx.ctx, token.params, le.c.config);
            }
            catch (e) {
                failed = true;
                error = e;
            }
            if (!failed && WorkflowRuntime._isThenable(result)) {
                if (r.sync) {
                    Promise.resolve(result).catch(() => undefined);
                    r.steps--;
                    throw new RuntimeException(`Handler "${le.c.type}" of entry "${le.c.id}" is async, use run()`, RuntimeException.ASYNC_HANDLER);
                }
                try {
                    result = (yield this._withTimeout(result, le, ctx.abort));
                    this._clockStale(r);
                }
                catch (e) {
                    failed = true;
                    error = e;
                }
            }
            if (failed) {
                this._fail(r, token, le, error, t0);
                continue;
            }
            this._schedule(r, this._after(r, le, this._apply(r, token, le, result, t0)));
        }
    }
    _context(r, token, le, resumed = null) {
        let abort = null;
        let signal = r.opts.signal ?? null;
        if (le.c.settings.timeout !== undefined && !r.sync) {
            const controller = new AbortController();
            r.opts.signal?.addEventListener('abort', () => controller.abort(r.opts.signal?.reason), { once: true });
            abort = controller;
            signal = controller.signal;
        }
        const ctx = {
            process: r.state,
            token: resumed === null ? token : { id: token.id, port: token.port, attempt: token.attempt, scope: token.scope, resumed: resumed },
            entry: le.info,
            signal: signal ?? WorkflowRuntime._NEVER,
            deadline: r.limits.deadline,
            global: r.global,
            credentials: le.noCredentials ?? new CredentialAccessor(le.c.credentials, this._options.credentials ?? null, {
                node: this._nodeId,
                tenant: r.state.tenant,
                process: r.state.id,
                workflow: r.lw.wf.id,
                entry: le.c.id
            }),
            logger: this._logger,
            remote: false,
            persistent: this._options.persistentChildren === true,
            now: this._now,
            subprocess: (workflow, params, options) => this._subprocess(r, workflow, params, options)
        };
        return { ctx: ctx, abort: abort };
    }
    _withTimeout(promise, le, abort) {
        const ms = le.c.settings.timeout;
        if (ms === undefined || abort === null) {
            return promise;
        }
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                const error = new Error(`entry "${le.c.id}" timed out after ${ms} ms`);
                error.name = 'TimeoutError';
                abort.abort(error);
                reject(error);
            }, ms);
            promise.then((v) => {
                clearTimeout(timer);
                resolve(v);
            }, (e) => {
                clearTimeout(timer);
                reject(e);
            });
        });
    }
    _remoteRequest(r, token, le) {
        const request = {
            protocol: Protocol.VERSION,
            request: this._newId(),
            owner: this._nodeId,
            process: r.state.id,
            tenant: r.state.tenant,
            token: token.id,
            port: token.port,
            attempt: token.attempt,
            entry: {
                workflow: r.lw.wf.id,
                id: le.c.id,
                type: le.c.type,
                typeVersion: le.c.typeVersion,
                name: le.c.name,
                config: le.c.config,
                credentials: { ...le.c.credentials }
            },
            params: { ...token.params },
            global: this._options.remoteGlobal === 'all' ? JSON.parse(JSON.stringify(r.state.global)) : {},
            deadline: r.limits.deadline,
            trace: r.trace !== null
        };
        if (le.c.settings.timeout !== undefined) {
            request.entry.timeout = le.c.settings.timeout;
        }
        return request;
    }
    _applyRemote(r, token, le, answer, t0) {
        let result;
        try {
            result = StepResultCodec.fromRemote(answer);
        }
        catch (e) {
            this._fail(r, token, le, e, t0);
            return;
        }
        this._schedule(r, this._after(r, le, this._apply(r, token, le, result, t0)));
    }
    async _dispatch(r) {
        const execute = this._options.remote?.execute;
        if (execute === undefined || r.dispatch.length === 0) {
            return;
        }
        const failures = [];
        await Promise.all(r.dispatch.map(async (d) => {
            try {
                await execute.call(this._options.remote, d.node, d.request);
            }
            catch (e) {
                failures.push({ token: d.request.token, error: e });
            }
        }));
        if (failures.length === 0 || this._running.has(r.state)) {
            for (const f of failures) {
                this._logger.severe(`remote dispatch of token ${f.token} failed: ${String(f.error)}`);
            }
            return;
        }
        for (const f of failures) {
            const token = r.state.tokens.find((t) => t.id === f.token);
            if (token?.stop?.reason === StopReason.remote) {
                token.remote = null;
                token.stop = { reason: StopReason.error, at: this._now(), message: `dispatch failed: ${f.error instanceof Error ? f.error.message : String(f.error)}` };
            }
        }
        this._refresh(r.state);
    }
    _guard(r, now) {
        if (r.opts.signal?.aborted === true) {
            return [StopReason.aborted, 'signal'];
        }
        if (r.steps >= r.limits.maxSteps) {
            return [StopReason.guard, 'maxSteps'];
        }
        if (now - r.began >= r.limits.maxRunTime) {
            return [StopReason.guard, 'maxRunTime'];
        }
        if (r.limits.deadline !== null && now >= r.limits.deadline) {
            return [StopReason.guard, 'deadline'];
        }
        return null;
    }
    _apply(r, token, le, result, t0) {
        switch (result.kind) {
            case 'emit':
                return this._emit(r, token, le, result.outputs, result.split === true, 'emit', t0, result.message);
            case 'wait': {
                const { wait } = result;
                if (wait.params !== undefined) {
                    token.params = { ...wait.params };
                }
                token.status = TokenStatus.stopped;
                token.stop = { reason: StopReason.wait, at: this._now() };
                token.wait = {
                    until: wait.until ?? null,
                    event: wait.event ?? null,
                    port: wait.rerun === true ? null : (wait.port ?? Ports.ACTION).toLowerCase(),
                    timeoutPort: wait.timeoutPort?.toLowerCase() ?? null
                };
                if (wait.task !== undefined) {
                    token.wait.task = wait.task;
                }
                this._trace(r, token, le, 'wait', t0, wait.event === undefined ? undefined : `event ${wait.event}`, undefined, token.params);
                return [];
            }
            case 'end':
                this._end(r, token, le, result.params ?? token.params, result.terminate === true, t0, result.outcome);
                return [];
            case 'jump': {
                const target = r.lw.byId.get(result.entry);
                if (target === undefined) {
                    this._stop(r, token, StopReason['node-missing'], `jump target "${result.entry}" not in workflow`);
                    return [];
                }
                const jumped = result.params ?? token.params;
                this._trace(r, token, le, 'jump', t0, result.entry, undefined, jumped);
                return this._place(r, token, { entry: target.index, port: target.c.inputs[0] ?? Ports.IN }, jumped, token.scope, false);
            }
        }
        return [];
    }
    _after(r, le, produced) {
        if (le.c.settings.breakpoint === EntryBreakpoint.after) {
            for (const token of produced) {
                if (!r.removed.has(token) && token.status === TokenStatus.ready) {
                    this._stop(r, token, StopReason.breakpoint, `after "${le.c.id}"`);
                    token.breakpointPassed = true;
                }
            }
        }
        return produced;
    }
    _emit(r, token, le, outputs, split, kind, t0, message) {
        const pairs = [];
        const missing = [];
        const ports = [];
        for (const output of outputs) {
            const port = output.port.toLowerCase();
            const targets = le.out.get(port);
            ports.push(port);
            if (targets === undefined || targets.length === 0) {
                missing.push(port);
                continue;
            }
            for (const target of targets) {
                pairs.push({ target: target, params: output.params ?? token.params });
            }
        }
        if (missing.length > 0) {
            this._stop(r, token, StopReason['missing-port'], `no edge for output port ${missing.join(', ')}`);
            return [];
        }
        if (r.trace !== null) {
            const first = pairs[0]?.params;
            this._trace(r, token, le, kind, t0, message, ports, pairs.every((p) => p.params === first) ? first : undefined);
        }
        if (!split && pairs.length === 1) {
            return this._place(r, token, pairs[0].target, pairs[0].params, token.scope, false);
        }
        if (pairs.length === 0) {
            this._remove(r, token);
            return [];
        }
        if (this._activeTokens(r) - 1 + pairs.length > r.limits.maxTokens) {
            this._stop(r, token, StopReason.guard, 'maxTokens');
            return [];
        }
        const splitId = `${token.id}@${r.state.stats.stepsTotal + r.steps}`;
        const produced = [];
        this._remove(r, token);
        const count = pairs.length;
        for (let index = 0; index < count; index++) {
            const pair = pairs[index];
            const frame = { split: splitId, index: index, count: count };
            let scope;
            if (token.scope.length === 0) {
                scope = [frame];
            }
            else {
                scope = token.scope.slice();
                scope.push(frame);
            }
            const child = this._newToken(token.entry, token.port, pair.params, scope);
            const placed = this._place(r, child, pair.target, pair.params, scope, true);
            for (const t of placed) {
                produced.push(t);
            }
        }
        return produced;
    }
    _place(r, token, target, params, scope, isNew) {
        if ('target' in target) {
            return this._handoff(r, token, target, params, isNew);
        }
        const le = r.lw.entries[target.entry];
        token.entry = le.c.id;
        token.port = target.port;
        token.params = params;
        token.scope = scope;
        token.attempt = 0;
        token.breakpointPassed = false;
        token.stop = null;
        token.wait = null;
        token.status = TokenStatus.ready;
        if (le.handler?.join !== undefined) {
            if (!isNew) {
                this._remove(r, token);
            }
            return this._joinArrive(r, token, le);
        }
        if (isNew) {
            r.state.tokens.push(token);
        }
        return [token];
    }
    _joinArrive(r, token, le) {
        const frame = token.scope.at(-1);
        const split = frame?.split ?? `solo:${token.id}`;
        let bySplit = r.joins.get(split);
        if (bySplit === undefined) {
            bySplit = new Map();
            r.joins.set(split, bySplit);
        }
        let slot = bySplit.get(le.c.id);
        if (slot === undefined) {
            const k = `${le.c.id}|${split}`;
            const stored = r.state.joins[k];
            if (stored !== undefined) {
                slot = { key: k, js: stored };
                bySplit.set(le.c.id, slot);
            }
        }
        const key = slot?.key ?? `${le.c.id}|${split}`;
        let js = slot?.js;
        if (js === undefined) {
            js = {
                entry: le.c.id,
                split: split,
                count: frame === undefined ? 1 : frame.count,
                scope: frame === undefined ? token.scope : token.scope.slice(0, -1),
                arrived: [],
                received: 0,
                done: false,
                deadline: null
            };
            r.state.joins[key] = js;
            bySplit.set(le.c.id, { key: key, js: js });
        }
        js.received++;
        if (js.done) {
            this._trace(r, token, le, 'join', this._now(), 'absorbed');
            if (js.count !== null && js.received >= js.count) {
                this._joinDrop(r, key, js);
            }
            return [];
        }
        js.arrived.push({ token: token.id, index: frame?.index ?? 0, params: token.params });
        const decision = (le.handler?.join)({ arrived: js.arrived, received: js.received, count: js.count, timedOut: false, now: r.now }, le.c.config);
        return this._joinDecide(r, key, js, le, decision);
    }
    _joinDecide(r, key, js, le, decision) {
        if (decision.kind === 'wait') {
            if (decision.deadline !== undefined && decision.deadline !== null && js.deadline === null) {
                js.deadline = decision.deadline;
            }
            return [];
        }
        js.arrived = [];
        js.done = true;
        js.deadline = null;
        if (js.count !== null && js.received >= js.count) {
            this._joinDrop(r, key, js);
        }
        else if (decision.rest === 'cancel') {
            this._joinDrop(r, key, js);
            this._cancelScope(r, js.split);
        }
        const token = this._newToken(le.c.id, Ports.IN, decision.params, [...js.scope]);
        r.state.tokens.push(token);
        return this._emit(r, token, le, [{ port: decision.port, params: decision.params }], false, 'join', this._now());
    }
    _cancelScope(r, split) {
        for (const token of r.state.tokens) {
            if (!r.removed.has(token) && token.scope.some((f) => f.split === split)) {
                this._remove(r, token);
                this._trace(r, token, null, 'cancel', this._now());
            }
        }
        for (const [key, js] of Object.entries(r.state.joins)) {
            if (js.scope.some((f) => f.split === split)) {
                this._joinDrop(r, key, js);
            }
        }
    }
    _clockStale(r) {
        r.clockSteps = WorkflowRuntime.CLOCK_EVERY;
    }
    _joinDrop(r, key, js) {
        delete r.state.joins[key];
        r.joins.get(js.split)?.delete(js.entry);
    }
    _handoff(r, token, target, params, isNew) {
        let workflow = null;
        if (target.workflow === null) {
            for (const id of this._workflows.keys()) {
                const lw = this._loaded(id);
                if (lw !== null && lw.byId.has(target.target)) {
                    workflow = lw;
                    break;
                }
            }
        }
        else {
            workflow = this._loaded(target.workflow);
        }
        if (workflow === null) {
            if (isNew) {
                r.state.tokens.push(token);
            }
            this._stop(r, token, StopReason['node-missing'], `target entry "${target.target}" is in no loaded workflow`);
            return [];
        }
        const child = this.create(workflow.wf.id, {
            start: target.target,
            params: params,
            parentId: r.state.id,
            rootId: r.state.rootId ?? r.state.id,
            tenant: r.state.tenant
        });
        r.spawned.push(child);
        if (!isNew) {
            this._remove(r, token);
        }
        this._trace(r, token, null, 'handoff', this._now(), `${workflow.wf.id}/${target.target} -> process ${child.id}`);
        return [];
    }
    _subprocess(r, workflow, params, options = {}) {
        const create = {
            params: params,
            parentId: r.state.id,
            rootId: r.state.rootId ?? r.state.id,
            tenant: r.state.tenant
        };
        if (options.version !== undefined) {
            create.version = options.version;
        }
        if (options.start !== undefined) {
            create.start = options.start;
        }
        const loader = this._options.loadWorkflow;
        if (!r.sync && loader !== undefined && this._loaded(workflow, options.version) === null) {
            return loader(workflow, options.version).then(async () => this._spawnChild(r, workflow, create));
        }
        return this._spawnChild(r, workflow, create);
    }
    _spawnChild(r, workflow, create) {
        const child = this.create(workflow, create);
        if (r.sync) {
            this.runSync(child, undefined, this._childOptions(r));
            this._options.onSpawn?.(child, r.state);
            return child;
        }
        return this.run(child, undefined, this._childOptions(r)).then((c) => {
            this._options.onSpawn?.(c, r.state);
            return c;
        });
    }
    _fail(r, token, le, error, t0) {
        const { retry, onError } = le.c.settings;
        const serialized = WorkflowRuntime._serializeError(error);
        if (retry !== undefined && token.attempt < retry.max) {
            token.attempt++;
            const delay = retry.delay * ((retry.backoff ?? 1) ** (token.attempt - 1));
            this._trace(r, token, le, 'retry', t0, `${token.attempt}/${retry.max}: ${serialized.message}`);
            if (delay <= 0) {
                r.stack.push(token);
                return;
            }
            token.status = TokenStatus.stopped;
            token.stop = { reason: StopReason.wait, at: this._now(), message: `retry ${token.attempt}/${retry.max}`, error: serialized };
            token.wait = { until: this._now() + delay, event: null, port: null, timeoutPort: null };
            return;
        }
        if (onError === EntryOnError.port && le.out.has(Ports.ERROR)) {
            const params = { ...token.params, error: { name: serialized.name, message: serialized.message } };
            this._schedule(r, this._emit(r, token, le, [{ port: Ports.ERROR, params: params }], false, 'error', t0));
            return;
        }
        this._stop(r, token, StopReason.error, serialized.message, serialized);
        if (!r.hasError) {
            r.hasError = true;
            r.error = error;
        }
        if (r.opts.failFast === true) {
            for (const t of r.state.tokens) {
                if (!r.removed.has(t) && t.status === TokenStatus.ready) {
                    this._stop(r, t, StopReason.aborted, 'failFast');
                }
            }
            r.halt = true;
        }
    }
    _end(r, token, le, params, terminate, t0, outcome) {
        this._remove(r, token);
        r.state.result = { ...params };
        if (outcome === undefined) {
            delete r.state.outcome;
        }
        else {
            r.state.outcome = outcome;
        }
        this._trace(r, token, le, 'end', t0, terminate ? 'terminate' : undefined, undefined, params);
        if (terminate) {
            for (const t of r.state.tokens) {
                this._remove(r, t);
            }
            r.state.joins = {};
            r.halt = true;
        }
    }
    _stop(r, token, reason, message, error) {
        token.status = TokenStatus.stopped;
        token.stop = { reason: reason, at: this._now() };
        if (message !== undefined) {
            token.stop.message = message;
        }
        if (error !== undefined) {
            token.stop.error = error;
        }
        this._trace(r, token, r.lw.byId.get(token.entry) ?? null, 'stop', this._now(), `${reason}${message === undefined ? '' : `: ${message}`}`);
    }
    _remove(r, token) {
        r.removed.add(token);
    }
    _schedule(r, tokens) {
        for (let i = tokens.length - 1; i >= 0; i--) {
            r.stack.push(tokens[i]);
        }
    }
    _activeTokens(r) {
        return r.state.tokens.length - r.removed.size;
    }
    _trace(r, token, le, kind, t0, message, ports, output) {
        if (r.trace === null) {
            return;
        }
        const now = this._now();
        const record = { at: now, token: token.id, entry: le?.c.id ?? token.entry, type: le?.c.type ?? '', kind: kind, ms: now - t0 };
        if (message !== undefined) {
            record.message = message;
        }
        if (ports !== undefined) {
            record.ports = ports;
        }
        if (r.traceParams) {
            record.params = JSON.parse(JSON.stringify(token.params));
            if (output !== undefined) {
                record.output = JSON.parse(JSON.stringify(output));
            }
        }
        r.trace.push(record);
        const limit = this._traceLimit();
        if (r.trace.length > limit * 1.25) {
            r.trace.splice(0, r.trace.length - limit);
        }
    }
    _traceLimit() {
        return this._options.traceLimit ?? WorkflowRuntime.TRACE_LIMIT;
    }
    _finish(r) {
        const { state } = r;
        const now = this._now();
        if (r.removed.size > 0) {
            state.tokens = state.tokens.filter((t) => !r.removed.has(t));
        }
        if (r.trace !== null && r.trace.length > this._traceLimit()) {
            r.trace.splice(0, r.trace.length - this._traceLimit());
        }
        state.stats.steps = r.steps;
        state.stats.stepsTotal += r.steps;
        state.stats.runTime = now - r.began;
        state.stats.workTime += now - r.began;
        this._running.delete(state);
        this._refresh(state);
    }
    _refresh(state) {
        const now = this._now();
        let wakeAt = null;
        let ready = false;
        let waiting = false;
        let failed = false;
        const due = (at) => {
            wakeAt = wakeAt === null ? at : Math.min(wakeAt, at);
        };
        for (const token of state.tokens) {
            const reason = token.stop?.reason;
            if (token.status === TokenStatus.ready || this._autoResume(token)) {
                ready = true;
                due(now);
            }
            else if (reason === StopReason.wait || reason === StopReason.remote) {
                waiting = true;
                if (token.wait?.until !== null && token.wait?.until !== undefined) {
                    due(token.wait.until);
                }
                if (token.remote?.deadline !== undefined && token.remote.result === undefined) {
                    due(token.remote.deadline);
                }
            }
            else if (reason === StopReason.error || reason === StopReason['node-missing']) {
                failed = true;
            }
        }
        for (const js of Object.values(state.joins)) {
            if (!js.done && js.deadline !== null) {
                waiting = true;
                due(js.deadline);
            }
        }
        state.wakeAt = wakeAt;
        if (state.tokens.length === 0 && Object.values(state.joins).every((js) => js.done)) {
            state.status = ProcessStatus.ended;
            state.stats.ended ??= now;
            state.joins = {};
        }
        else if (failed && !ready && !waiting) {
            state.status = ProcessStatus.failed;
        }
        else {
            state.status = ProcessStatus.waiting;
        }
    }
    _due(token, now) {
        if (token.status !== TokenStatus.stopped) {
            return false;
        }
        if (token.stop?.reason === StopReason.wait) {
            return token.wait?.until !== null && token.wait?.until !== undefined && token.wait.until <= now;
        }
        if (token.stop?.reason === StopReason.remote) {
            return token.remote?.deadline !== undefined && token.remote.result === undefined && token.remote.deadline <= now;
        }
        return this._autoResume(token);
    }
    _dropRemote(token) {
        if (token.remote === null) {
            return;
        }
        const { node, request } = token.remote;
        token.remote = null;
        this._options.remote?.cancel?.(node, request).catch((e) => this._logger.warning(`remote cancel failed: ${String(e)}`));
    }
    _autoResume(token) {
        const reason = token.stop?.reason;
        return token.status === TokenStatus.stopped &&
            (reason === StopReason.guard || reason === StopReason.aborted) &&
            AUTO_RESUME.has(token.stop?.message ?? '');
    }
    _newToken(entry, port, params, scope) {
        return {
            id: this._tokenId(),
            entry: entry,
            port: port,
            params: params,
            status: TokenStatus.ready,
            scope: scope,
            attempt: 0,
            stop: null,
            wait: null,
            breakpointPassed: false,
            remote: null
        };
    }
    _childOptions(r) {
        const options = {};
        if (r.opts.signal !== undefined) {
            options.signal = r.opts.signal;
        }
        if (r.opts.trace !== undefined) {
            options.trace = r.opts.trace;
        }
        if (r.opts.failFast !== undefined) {
            options.failFast = r.opts.failFast;
        }
        return options;
    }
    _throwOnError(r) {
        if (r.opts.throwOnError === true && r.hasError) {
            throw new RuntimeException(`Entry error: ${WorkflowRuntime._serializeError(r.error).message}`, RuntimeException.STEP_ERROR, { cause: r.error });
        }
    }
    _assertIdle(state) {
        if (this._running.has(state)) {
            throw new RuntimeException(`Process "${state.id}" is running`, RuntimeException.ALREADY_RUNNING);
        }
    }
    _loaded(id, version) {
        const versions = this._workflows.get(id);
        if (versions === undefined) {
            return null;
        }
        if (version !== undefined) {
            return versions.get(version) ?? null;
        }
        let latest = null;
        for (const lw of versions.values()) {
            if (latest === null || lw.wf.version > latest.wf.version) {
                latest = lw;
            }
        }
        return latest;
    }
    _loadedOrLoad(wf) {
        const loaded = this._loaded(wf.id, wf.version);
        if (loaded !== null && loaded.wf.hash === wf.hash) {
            return loaded;
        }
        this.load(wf);
        return this._loaded(wf.id, wf.version);
    }
    _workflowFor(state) {
        if (state.autoAdopt) {
            const latest = this._loaded(state.workflow);
            if (latest !== null && latest.wf.version > state.version) {
                this._adopt(state, latest.wf, {}, true);
            }
        }
        const lw = this._loaded(state.workflow, state.version);
        if (lw === null) {
            throw new RuntimeException(`Workflow "${state.workflow}" version ${state.version} is not loaded`, RuntimeException.UNKNOWN_WORKFLOW);
        }
        if (lw.wf.hash !== state.hash) {
            throw new RuntimeException(`Workflow "${state.workflow}" version ${state.version} changed (hash ${lw.wf.hash}, process ${state.hash}), save it as a new version`, RuntimeException.HASH_MISMATCH);
        }
        return lw;
    }
    _adopt(state, target, mapping, force) {
        const report = this.adoptCheck(state, target, mapping);
        if (!report.ok && !force) {
            return report;
        }
        const next = this._loadedOrLoad(target);
        const now = this._now();
        for (const token of state.tokens) {
            const le = next.byId.get(mapping[token.entry] ?? token.entry);
            if (le === undefined) {
                token.status = TokenStatus.stopped;
                token.stop = { reason: StopReason['node-missing'], at: now, message: `entry "${token.entry}" not in version ${target.version}` };
                continue;
            }
            token.entry = le.c.id;
            if (!le.c.inputs.includes(token.port)) {
                token.port = le.c.inputs[0] ?? Ports.IN;
            }
        }
        const joins = {};
        for (const js of Object.values(state.joins)) {
            const le = next.byId.get(mapping[js.entry] ?? js.entry);
            if (le?.handler?.join === undefined) {
                for (const arrival of js.arrived) {
                    const token = this._newToken(js.entry, Ports.IN, arrival.params, [...js.scope, { split: js.split, index: arrival.index, count: js.count }]);
                    token.status = TokenStatus.stopped;
                    token.stop = { reason: StopReason['node-missing'], at: now, message: `join "${js.entry}" not in version ${target.version}` };
                    state.tokens.push(token);
                }
                continue;
            }
            joins[`${le.c.id}|${js.split}`] = { ...js, entry: le.c.id };
        }
        state.joins = joins;
        state.version = target.version;
        state.hash = target.hash;
        this._refresh(state);
        return { ...report, ok: true };
    }
    static _isThenable(value) {
        return typeof value === 'object' && value !== null && typeof value.then === 'function';
    }
    static _serializeError(e) {
        if (e instanceof Error) {
            const err = { name: e.name, message: e.message };
            const code = e.code;
            if (e.stack !== undefined) {
                err.stack = e.stack;
            }
            if (typeof code === 'string' || typeof code === 'number') {
                err.code = code;
            }
            return err;
        }
        return { name: 'Error', message: String(e) };
    }
}
//# sourceMappingURL=WorkflowRuntime.js.map