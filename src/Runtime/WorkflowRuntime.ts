// New: token runtime — runs processes (ProcessState) on compiled workflows
import {Logger} from '../Core/Logger/Logger.js';
import {BasicHandlers} from '../Handlers/BasicHandlers.js';
import {Protocol} from '../Protocol/Protocol.js';
import {StepResultCodec} from '../Protocol/StepResultCodec.js';
import {
    EntryBreakpoint,
    EntryOnError,
    type JoinState,
    ProcessStatus,
    type ProcessState,
    type RemoteStepRequest,
    type RemoteStepResult,
    SchemaRemoteStepResult,
    type ScopeFrame,
    type StopError,
    StopReason,
    type Token,
    TokenStatus,
    type TokenWait,
    type TraceRecord
} from '../Schemas/index.js';
import type {ExecutionRouter, StepInfo} from '../Spi/ExecutionRouter.js';
import type {CompiledTarget, CompiledWorkflow} from './CompiledWorkflow.js';
import {CredentialAccessor} from './CredentialAccessor.js';
import type {JoinDecision, RunContext, SubprocessOptions} from './EntryHandler.js';
import {EntryHandlerRegistry} from './EntryHandlerRegistry.js';
import {GlobalData} from './GlobalData.js';
import type {Limits} from './Limits.js';
import {RuntimeLimits} from './RuntimeLimits.js';
import type {Params} from './Params.js';
import {Ports} from './Ports.js';
import type {LoadedEntry, LoadedWorkflow, RunState} from './RuntimeInternals.js';
import {RuntimeException} from './RuntimeException.js';
import type {AdoptReport, AdoptTokenReport, CreateOptions, RunOptions, RuntimeOptions} from './RuntimeOptions.js';
import type {Emit, StepResult} from './StepResult.js';
import {WorkflowCompiler} from './WorkflowCompiler.js';

/**
 * Guard messages that resume automatically on the next run (per-run limits, aborted run).
 */
const AUTO_RESUME = new Set<string>(['maxSteps', 'maxRunTime', 'signal']);

/**
 * WorkflowRuntime - executes processes with the token model (docs/runtime-api.md §5, §6).
 *
 * A process is plain data (ProcessState, JSON-serializable); the runtime mutates and returns it. Each branch is a
 * token; a step runs the handler of the entry the token is on and applies its StepResult (move, split, wait, end,
 * jump). Ready tokens run one after another, depth-first (R1). Entry errors stop only their token (Q4, R2) unless
 * retry / onError port apply. Stops are visible (reason + message) and resumable: resume(), retry(), moveTo().
 *
 * A process stays on the definition version it was created with until adopt() (A2), or automatically when the
 * workflow has autoAdopt.
 */
export class WorkflowRuntime {

    /**
     * Handlers.
     */
    public readonly handlers: EntryHandlerRegistry;

    protected _options: RuntimeOptions;

    protected _now: () => number;

    protected _newId: () => string;

    /**
     * Token ids: idGenerator when set, else a random prefix per runtime + counter (randomUUID per token is too slow
     * for splits; unique as long as the prefix is).
     */
    protected _tokenId: () => string;

    /**
     * ctx.signal of steps without timeout and run signal (never aborts).
     */
    protected static readonly _NEVER: AbortSignal = new AbortController().signal;

    /**
     * Steps per clock read in the step loop (guards maxRunTime / deadline may act up to this many steps late).
     */
    public static readonly CLOCK_EVERY: number = 16;

    /**
     * Default max. records of a process trace (RuntimeOptions.traceLimit), the oldest are dropped.
     */
    public static readonly TRACE_LIMIT: number = 1000;

    protected _logger: Logger;

    protected _router: ExecutionRouter | null;

    protected _nodeId: string;

    /**
     * Loaded workflows: id -> version -> loaded.
     */
    protected _workflows: Map<string, Map<number, LoadedWorkflow>> = new Map<string, Map<number, LoadedWorkflow>>();

    /**
     * Processes in a run.
     */
    protected _running: WeakSet<ProcessState> = new WeakSet<ProcessState>();

    /**
     * Constructor.
     * @param {RuntimeOptions} options
     */
    public constructor(options: RuntimeOptions = {}) {
        this._options = options;
        this.handlers = options.handlers ?? BasicHandlers.register(new EntryHandlerRegistry());
        this._now = options.now ?? Date.now;
        this._newId = options.idGenerator ?? ((): string => globalThis.crypto.randomUUID());

        if (options.idGenerator === undefined) {
            const prefix = globalThis.crypto.randomUUID();
            let seq = 0;

            this._tokenId = (): string => `${prefix}.${(++seq).toString(36)}`;
        } else {
            this._tokenId = this._newId;
        }
        this._logger = options.logger ?? Logger.getChildLogger('WorkflowRuntime');
        this._router = options.router ?? null;
        this._nodeId = options.nodeId ?? 'local';
    }

    // -----------------------------------------------------------------------------------------------------------------
    // workflows

    /**
     * Load a compiled workflow (several versions per id may be loaded).
     * @param {CompiledWorkflow} wf
     */
    public load(wf: CompiledWorkflow): void {
        const entries = wf.entries.map((c: CompiledWorkflow['entries'][number], index: number): LoadedEntry => {
            const handler = this.handlers.get(c.type, c.typeVersion);

            if (handler === null && this._router === null) {
                throw new RuntimeException(`No handler for "${c.type}" version ${c.typeVersion} (and no router for remote execution)`, RuntimeException.UNKNOWN_HANDLER);
            }

            const step: StepInfo = {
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
                info: {workflow: wf.id, id: c.id, type: c.type, typeVersion: c.typeVersion, name: c.name},
                noCredentials: Object.keys(c.credentials).length === 0 ?
                    new CredentialAccessor({}, null, {node: this._nodeId, tenant: null, process: '', workflow: wf.id, entry: c.id}) :
                    null,
                out: new Map<string, readonly CompiledTarget[]>(Object.entries(c.out))
            };
        });

        const versions = this._workflows.get(wf.id) ?? new Map<number, LoadedWorkflow>();

        versions.set(wf.version, {
            wf: wf,
            entries: entries,
            byId: new Map<string, LoadedEntry>(entries.map((e: LoadedEntry): [string, LoadedEntry] => [e.c.id, e]))
        });

        this._workflows.set(wf.id, versions);
    }

    /**
     * Compile a definition with the handlers of this runtime and load it.
     * @param {unknown} definition
     * @returns {CompiledWorkflow}
     * @throws {CompileException}
     */
    public loadDefinition(definition: unknown): CompiledWorkflow {
        const wf = WorkflowCompiler.assert(definition, this.handlers, this._options.capabilities === undefined ? {} : {capabilities: this._options.capabilities});

        this.load(wf);

        return wf;
    }

    /**
     * Unload a workflow (all versions or one).
     * @param {string} id
     * @param {number} version
     */
    public unload(id: string, version?: number): void {
        if (version === undefined) {
            this._workflows.delete(id);
            return;
        }

        this._workflows.get(id)?.delete(version);
    }

    /**
     * Loaded workflow (latest version without a version).
     * @param {string} id
     * @param {number} version
     * @returns {CompiledWorkflow|null}
     */
    public get(id: string, version?: number): CompiledWorkflow | null {
        return this._loaded(id, version)?.wf ?? null;
    }

    // -----------------------------------------------------------------------------------------------------------------
    // processes

    /**
     * Create a process with one token on the start entry. Nothing runs yet.
     * @param {string} workflowId
     * @param {CreateOptions} options
     * @returns {ProcessState}
     */
    public create(workflowId: string, options: CreateOptions = {}): ProcessState {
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
            meta: {...options.meta ?? {}},
            global: {...options.global ?? {}},
            tokens: [this._newToken(start.c.id, start.c.inputs[0] ?? Ports.IN, {...options.params ?? {}}, [])],
            joins: {},
            stats: {steps: 0, stepsTotal: 0, runTime: 0, workTime: 0, began: null, ended: null},
            result: null,
            wakeAt: now
        };
    }

    /**
     * Run all ready (and due) tokens until each stopped or ended or a limit hit. Never throws for entry errors (Q4).
     * @param {ProcessState} state
     * @param {Params} params merged into the ready tokens (Q1)
     * @param {RunOptions} options
     * @returns {Promise<ProcessState>}
     */
    public async run(state: ProcessState, params?: Params, options: RunOptions = {}): Promise<ProcessState> {
        const r = this._begin(state, params, options, false);

        try {
            const gen = this._loop(r);
            let it = gen.next();

            while (it.done !== true) {
                try {
                    // eslint-disable-next-line no-await-in-loop -- R1: steps run one after another
                    const value = await it.value;

                    it = gen.next(value);
                } catch (e) {
                    it = gen.throw(e);
                }
            }
        } finally {
            this._finish(r);
        }

        await this._dispatch(r);

        for (const child of r.spawned) {
            // eslint-disable-next-line no-await-in-loop -- children run one after another
            await this.run(child, undefined, this._childOptions(r));
            this._options.onSpawn?.(child, state);
        }

        this._throwOnError(r);

        return state;
    }

    /**
     * run() for sync handlers only.
     * @param {ProcessState} state
     * @param {Params} params
     * @param {RunOptions} options
     * @returns {ProcessState}
     * @throws {RuntimeException} ASYNC_HANDLER when a handler returns a Promise (the token stays ready)
     */
    public runSync(state: ProcessState, params?: Params, options: RunOptions = {}): ProcessState {
        const r = this._begin(state, params, options, true);

        try {
            this._loop(r).next();
        } finally {
            this._finish(r);
        }

        this._dispatch(r).catch((e: unknown): void => this._logger.severe(`remote dispatch failed: ${String(e)}`));

        for (const child of r.spawned) {
            this.runSync(child, undefined, this._childOptions(r));
            this._options.onSpawn?.(child, state);
        }

        this._throwOnError(r);

        return state;
    }

    /**
     * Event / data for tokens waiting on `event` (or one token). Makes them ready; call run() after.
     * @param {ProcessState} state
     * @param {string} event
     * @param {Params} data merged into the token params
     * @param {string} tokenId
     * @returns {number} count of resumed tokens
     */
    public resume(state: ProcessState, event: string, data?: Params, tokenId?: string): number {
        this._assertIdle(state);

        let count = 0;

        for (const token of state.tokens) {
            if (token.stop?.reason !== StopReason.wait || token.wait?.event !== event || (tokenId !== undefined && token.id !== tokenId)) {
                continue;
            }

            token.params = {...token.params, ...data ?? {}};
            token.status = TokenStatus.ready;
            token.stop = null;
            token.wait = {...token.wait, until: null, event: null};
            count++;
        }

        this._refresh(state);

        return count;
    }

    /**
     * Retry stopped tokens now (error, breakpoint, missing port, guard, wait). A breakpoint is passed, a wait skipped.
     * @param {ProcessState} state
     * @param {string} tokenId default all stopped tokens
     * @returns {number} count of tokens made ready
     */
    public retry(state: ProcessState, tokenId?: string): number {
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
                token.wait = {...token.wait, until: null, event: null};
            } else {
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

    /**
     * Repair: move a token to another entry of its version (made ready).
     * @param {ProcessState} state
     * @param {string} tokenId
     * @param {string} entryId
     */
    public moveTo(state: ProcessState, tokenId: string, entryId: string): void {
        this._assertIdle(state);

        const token = state.tokens.find((t: Token): boolean => t.id === tokenId);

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

    /**
     * Result of a remote step (RemoteExecutor.execute()): stored on the token, applied by the next run.
     * @param {ProcessState} state
     * @param {unknown} data RemoteStepResult (validated here)
     * @returns {boolean} false if no token waits for this request (late or duplicate answer)
     */
    public complete(state: ProcessState, data: unknown): boolean {
        this._assertIdle(state);

        const result = Protocol.assert(SchemaRemoteStepResult, data, 'remote step result');
        const token = state.tokens.find((t: Token): boolean => t.id === result.token && t.remote?.request === result.request);

        if (token === undefined || token.remote === null || token.stop?.reason !== StopReason.remote) {
            return false;
        }

        token.remote.result = result;
        token.status = TokenStatus.ready;
        token.stop = null;
        this._refresh(state);

        return true;
    }

    /**
     * Cancel one token or the whole process (status aborted).
     * @param {ProcessState} state
     * @param {string} tokenId
     */
    public cancel(state: ProcessState, tokenId?: string): void {
        this._assertIdle(state);

        for (const token of state.tokens) {
            if (token.remote !== null && (tokenId === undefined || token.id === tokenId)) {
                this._options.remote?.cancel?.(token.remote.node, token.remote.request).catch((e: unknown): void => this._logger.warning(`remote cancel failed: ${String(e)}`));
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

        state.tokens = state.tokens.filter((t: Token): boolean => t.id !== tokenId);

        if (state.tokens.length === before) {
            throw new RuntimeException(`Unknown token "${tokenId}"`, RuntimeException.UNKNOWN_TOKEN);
        }

        this._refresh(state);
    }

    /**
     * Definition change (A2, "Übernehmen"): what would adopting the target version do? No change to the state.
     * @param {ProcessState} state
     * @param {CompiledWorkflow} target loaded or not
     * @param {Record<string, string>} mapping old entry id -> new entry id
     * @returns {AdoptReport}
     */
    public adoptCheck(state: ProcessState, target: CompiledWorkflow, mapping: Record<string, string> = {}): AdoptReport {
        const next = this._loadedOrLoad(target);
        const prev = this._loaded(state.workflow, state.version);
        const tokens: AdoptTokenReport[] = [];
        const migrations: AdoptReport['migrations'] = [];
        const seen = new Set<string>();
        const resolve = (entry: string): LoadedEntry | null => next.byId.get(mapping[entry] ?? entry) ?? null;

        const migration = (entry: string, le: LoadedEntry): void => {
            const old = prev?.byId.get(entry);

            if (old !== undefined && old.c.typeVersion !== le.c.typeVersion && !seen.has(le.c.id)) {
                seen.add(le.c.id);
                migrations.push({entry: le.c.id, fromVersion: old.c.typeVersion, toVersion: le.c.typeVersion});
            }
        };

        for (const token of state.tokens) {
            const le = resolve(token.entry);
            const report: AdoptTokenReport = {token: token.id, entry: token.entry, target: le?.c.id ?? null};

            if (le === null) {
                report.reason = 'missing';
            } else {
                if (!le.c.inputs.includes(token.port)) {
                    report.reason = 'port-changed';
                }

                migration(token.entry, le);
            }

            tokens.push(report);
        }

        for (const [key, js] of Object.entries(state.joins)) {
            const le = resolve(js.entry);
            const report: AdoptTokenReport = {token: key, entry: js.entry, target: le?.c.id ?? null};

            if (le === null) {
                report.reason = 'missing';
            } else if (le.handler?.join === undefined) {
                report.reason = 'join-changed';
            }

            tokens.push(report);
        }

        return {
            ok: tokens.every((t: AdoptTokenReport): boolean => t.reason === undefined || t.reason === 'port-changed'),
            from: state.version,
            to: target.version,
            tokens: tokens,
            migrations: migrations
        };
    }

    /**
     * Move the process to the target version: tokens by entry id or mapping. Applied only if adoptCheck() is ok.
     * @param {ProcessState} state
     * @param {CompiledWorkflow} target
     * @param {Record<string, string>} mapping old entry id -> new entry id
     * @returns {AdoptReport}
     */
    public adopt(state: ProcessState, target: CompiledWorkflow, mapping: Record<string, string> = {}): AdoptReport {
        this._assertIdle(state);

        return this._adopt(state, target, mapping, false);
    }

    // -----------------------------------------------------------------------------------------------------------------
    // run

    /**
     * Prepare a run.
     * @param {ProcessState} state
     * @param {Params} params
     * @param {RunOptions} opts
     * @param {boolean} sync
     * @returns {RunState}
     */
    protected _begin(state: ProcessState, params: Params | undefined, opts: RunOptions, sync: boolean): RunState {
        this._assertIdle(state);

        const lw = this._workflowFor(state);
        const now = this._now();
        const limits: Limits = RuntimeLimits.merge(this._options.limits, lw.wf.limits, opts.limits);
        // run option over the workflow settings
        const traceMode = opts.trace ?? lw.wf.trace;
        let trace: TraceRecord[] | null = null;

        if (traceMode !== false) {
            state.trace ??= [];
            trace = state.trace;
        }

        this._running.add(state);
        state.status = ProcessStatus.running;
        state.stats.began ??= now;
        state.stats.steps = 0;

        const r: RunState = {
            state: state,
            lw: lw,
            limits: limits,
            opts: opts,
            sync: sync,
            stack: [],
            removed: new Set<Token>(),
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
            joins: new Map<string, Map<string, {key: string; js: JoinState;}>>()
        };

        const ready: Token[] = [];

        for (const token of state.tokens) {
            if (this._due(token, now)) {
                if (token.stop?.reason === StopReason.wait && token.wait !== null && token.wait.event !== null && token.wait.timeoutPort !== null) {
                    token.wait = {...token.wait, port: token.wait.timeoutPort};
                }

                token.status = TokenStatus.ready;
                token.stop = null;
            }

            if (token.status === TokenStatus.ready) {
                if (params !== undefined) {
                    token.params = opts.merge === 'stored-wins' ? {...params, ...token.params} : {...token.params, ...params};
                }

                ready.push(token);
            }
        }

        // join timeouts
        for (const [key, js] of Object.entries(state.joins)) {
            const le = lw.byId.get(js.entry);

            if (js.done || js.deadline === null || js.deadline > now || le?.handler?.join === undefined) {
                continue;
            }

            const decision = (le.handler as NonNullable<LoadedEntry['handler']>).join!({arrived: js.arrived, received: js.received, count: js.count, timedOut: true, now: now}, le.c.config);

            if (decision.kind === 'wait') {
                js.deadline = null;
            } else {
                ready.push(...this._joinDecide(r, key, js, le, decision));
            }
        }

        this._schedule(r, ready);

        return r;
    }

    /**
     * The step loop. Yields only for async handlers (never in sync mode).
     * @param {RunState} r
     * @returns {Generator}
     */
    protected* _loop(r: RunState): Generator<PromiseLike<unknown>, void, unknown> {
        while (r.stack.length > 0 && !r.halt) {
            const token = r.stack.pop() as Token;

            if (r.removed.has(token) || token.status !== TokenStatus.ready) {
                continue;
            }

            // the clock is read every CLOCK_EVERY steps, after every await and always while tracing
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

            // remote step without result until its deadline (woken by _due)
            if (token.remote !== null && token.remote.result === undefined) {
                const {node} = token.remote;

                this._dropRemote(token);
                r.steps++;
                this._fail(r, token, le, Object.assign(new Error(`remote step on node "${node}" got no result in time`), {code: 'REMOTE_TIMEOUT'}), t0);
                continue;
            }

            // result of a remote step arrived (complete())
            if (token.remote?.result !== undefined) {
                const remote = token.remote.result as RemoteStepResult;

                token.remote = null;
                r.steps++;
                this._applyRemote(r, token, le, remote, t0);
                continue;
            }

            // end of a wait: continue on the stored port without running the entry again
            let resumed: TokenWait | null = null;

            if (token.wait !== null) {
                const {port} = token.wait;

                resumed = token.wait;
                token.wait = null;

                if (port !== null) {
                    r.steps++;
                    this._schedule(r, this._after(r, le, this._emit(r, token, le, [{port: port}], false, 'resume', t0)));
                    continue;
                }
            }

            if (le.c.settings.breakpoint === EntryBreakpoint.before && !token.breakpointPassed) {
                this._stop(r, token, StopReason.breakpoint, `before "${le.c.id}"`);
                continue;
            }

            // deadline (Unix s): continue on the timeout port without running the entry
            const {deadline} = le.c.settings;

            if (deadline !== undefined && t0 > deadline * 1000 && le.out.has(Ports.TIMEOUT)) {
                r.steps++;
                this._schedule(r, this._after(r, le, this._emit(r, token, le, [{port: Ports.TIMEOUT}], false, 'timeout', t0)));
                continue;
            }

            // routing (local, other node, nowhere); owner-only entries (user tasks) always run here
            if (this._router !== null && le.handler?.ownerOnly !== true) {
                const decision = this._router.route(le.step, {process: r.state.id, tenant: r.state.tenant});

                if (decision.target === 'none') {
                    this._stop(r, token, StopReason['node-missing'], decision.reason);
                    continue;
                }

                if (decision.target === 'node' && decision.node !== this._nodeId) {
                    const remote = this._options.remote;
                    const request = this._remoteRequest(r, token, le);

                    r.steps++;

                    if (remote?.call !== undefined && !r.sync) {
                        let answer: RemoteStepResult;

                        try {
                            answer = (yield remote.call(decision.node, request)) as RemoteStepResult;
                            this._clockStale(r);
                        } catch (e) {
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

                    token.remote = {node: decision.node, request: request.request};

                    const timeout = le.c.settings.timeout === undefined ? this._options.remoteTimeoutMs : le.c.settings.timeout + (this._options.remoteGraceMs ?? 10_000);

                    if (timeout !== undefined) {
                        token.remote.deadline = t0 + timeout;
                    }

                    this._stop(r, token, StopReason.remote, `node "${decision.node}"`);
                    r.dispatch.push({node: decision.node, request: request});
                    continue;
                }
            }

            if (le.handler === null) {
                this._stop(r, token, StopReason['node-missing'], `no handler "${le.c.type}" version ${le.c.typeVersion} on node "${this._nodeId}"`);
                continue;
            }

            r.steps++;

            let result: StepResult | PromiseLike<StepResult> | undefined;
            let failed = false;
            let error: unknown;
            const ctx = this._context(r, token, le, resumed);

            try {
                result = le.handler.run(ctx.ctx, token.params, le.c.config);
            } catch (e) {
                failed = true;
                error = e;
            }

            if (!failed && WorkflowRuntime._isThenable(result)) {
                if (r.sync) {
                    Promise.resolve(result).catch((): undefined => undefined);
                    r.steps--;

                    throw new RuntimeException(`Handler "${le.c.type}" of entry "${le.c.id}" is async, use run()`, RuntimeException.ASYNC_HANDLER);
                }

                try {
                    result = (yield this._withTimeout(result, le, ctx.abort)) as StepResult;
                    this._clockStale(r);
                } catch (e) {
                    failed = true;
                    error = e;
                }
            }

            if (failed) {
                this._fail(r, token, le, error, t0);
                continue;
            }

            this._schedule(r, this._after(r, le, this._apply(r, token, le, result as StepResult, t0)));
        }
    }

    /**
     * Context of a step.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @returns {object}
     */
    protected _context(r: RunState, token: Token, le: LoadedEntry, resumed: TokenWait | null = null): {ctx: RunContext; abort: AbortController | null;} {
        let abort: AbortController | null = null;
        let signal = r.opts.signal ?? null;

        if (le.c.settings.timeout !== undefined && !r.sync) {
            const controller = new AbortController();

            r.opts.signal?.addEventListener('abort', (): void => controller.abort(r.opts.signal?.reason), {once: true});
            abort = controller;
            signal = controller.signal;
        }

        const ctx: RunContext = {
            process: r.state,
            // the wait the entry runs again after (rerun) is visible to the handler only, not stored
            token: resumed === null ? token : {id: token.id, port: token.port, attempt: token.attempt, scope: token.scope, resumed: resumed},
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
            subprocess: (workflow: string, params?: Params, options?: SubprocessOptions): ProcessState | Promise<ProcessState> => this._subprocess(r, workflow, params, options)
        };

        return {ctx: ctx, abort: abort};
    }

    /**
     * Entry timeout for async handlers.
     * @param {PromiseLike<StepResult>} promise
     * @param {LoadedEntry} le
     * @param {AbortController|null} abort
     * @returns {PromiseLike<StepResult>}
     */
    protected _withTimeout(promise: PromiseLike<StepResult>, le: LoadedEntry, abort: AbortController | null): PromiseLike<StepResult> {
        const ms = le.c.settings.timeout;

        if (ms === undefined || abort === null) {
            return promise;
        }

        return new Promise<StepResult>((resolve: (v: StepResult) => void, reject: (e: unknown) => void): void => {
            const timer = setTimeout((): void => {
                const error = new Error(`entry "${le.c.id}" timed out after ${ms} ms`);

                error.name = 'TimeoutError';
                abort.abort(error);
                reject(error);
            }, ms);

            promise.then((v: StepResult): void => {
                clearTimeout(timer);
                resolve(v);
            }, (e: unknown): void => {
                clearTimeout(timer);
                reject(e);
            });
        });
    }

    /**
     * Request for a remote step.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @returns {RemoteStepRequest}
     */
    protected _remoteRequest(r: RunState, token: Token, le: LoadedEntry): RemoteStepRequest {
        const request: RemoteStepRequest = {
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
                credentials: {...le.c.credentials}
            },
            params: {...token.params},
            global: this._options.remoteGlobal === 'all' ? JSON.parse(JSON.stringify(r.state.global)) as Record<string, unknown> : {},
            deadline: r.limits.deadline,
            trace: r.trace !== null
        };

        if (le.c.settings.timeout !== undefined) {
            request.entry.timeout = le.c.settings.timeout;
        }

        return request;
    }

    /**
     * Apply the result of a remote step (error -> retry / error port / stop).
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @param {RemoteStepResult} answer
     * @param {number} t0
     */
    protected _applyRemote(r: RunState, token: Token, le: LoadedEntry, answer: RemoteStepResult, t0: number): void {
        let result: StepResult;

        try {
            result = StepResultCodec.fromRemote(answer);
        } catch (e) {
            this._fail(r, token, le, e, t0);
            return;
        }

        this._schedule(r, this._after(r, le, this._apply(r, token, le, result, t0)));
    }

    /**
     * Send the requests of fire-and-forget remote steps (after the run, the state is consistent). A failed send stops
     * the token with error.
     * @param {RunState} r
     * @returns {Promise<void>}
     */
    protected async _dispatch(r: RunState): Promise<void> {
        const execute = this._options.remote?.execute;

        if (execute === undefined || r.dispatch.length === 0) {
            return;
        }

        const failures: {token: string; error: unknown;}[] = [];

        await Promise.all(r.dispatch.map(async(d: {node: string; request: RemoteStepRequest;}): Promise<void> => {
            try {
                await execute.call(this._options.remote, d.node, d.request);
            } catch (e) {
                failures.push({token: d.request.token, error: e});
            }
        }));

        if (failures.length === 0 || this._running.has(r.state)) {
            for (const f of failures) {
                this._logger.severe(`remote dispatch of token ${f.token} failed: ${String(f.error)}`);
            }

            return;
        }

        for (const f of failures) {
            const token = r.state.tokens.find((t: Token): boolean => t.id === f.token);

            if (token?.stop?.reason === StopReason.remote) {
                token.remote = null;
                token.stop = {reason: StopReason.error, at: this._now(), message: `dispatch failed: ${f.error instanceof Error ? f.error.message : String(f.error)}`};
            }
        }

        this._refresh(r.state);
    }

    /**
     * Guard check before a step.
     * @param {RunState} r
     * @returns {[StopReason, string]|null}
     */
    protected _guard(r: RunState, now: number): [StopReason, string] | null {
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

    /**
     * Apply a step result.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @param {StepResult} result
     * @param {number} t0
     * @returns {Token[]} tokens to schedule
     */
    protected _apply(r: RunState, token: Token, le: LoadedEntry, result: StepResult, t0: number): Token[] {
        switch (result.kind) {
            case 'emit':
                return this._emit(r, token, le, result.outputs, result.split === true, 'emit', t0, result.message);

            case 'wait': {
                const {wait} = result;

                if (wait.params !== undefined) {
                    token.params = {...wait.params};
                }

                token.status = TokenStatus.stopped;
                token.stop = {reason: StopReason.wait, at: this._now()};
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

                return this._place(r, token, {entry: target.index, port: target.c.inputs[0] ?? Ports.IN}, jumped, token.scope, false);
            }
        }

        return [];
    }

    /**
     * Breakpoint after an entry: stop the produced tokens.
     * @param {RunState} r
     * @param {LoadedEntry} le
     * @param {Token[]} produced
     * @returns {Token[]}
     */
    protected _after(r: RunState, le: LoadedEntry, produced: Token[]): Token[] {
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

    /**
     * Outputs of a step: move the token (1 target) or split (several targets / explicit split).
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @param {Emit[]} outputs
     * @param {boolean} split
     * @param {string} kind trace kind
     * @param {string} [message] note of the step for the trace
     * @param {number} t0
     * @returns {Token[]}
     */
    protected _emit(r: RunState, token: Token, le: LoadedEntry, outputs: readonly Emit[], split: boolean, kind: string, t0: number, message?: string): Token[] {
        const pairs: {target: CompiledTarget; params: Params;}[] = [];
        const missing: string[] = [];
        const ports: string[] = [];

        for (const output of outputs) {
            const port = output.port.toLowerCase();
            const targets = le.out.get(port);

            ports.push(port);

            if (targets === undefined || targets.length === 0) {
                missing.push(port);
                continue;
            }

            for (const target of targets) {
                pairs.push({target: target, params: output.params ?? token.params});
            }
        }

        if (missing.length > 0) {
            this._stop(r, token, StopReason['missing-port'], `no edge for output port ${missing.join(', ')}`);
            return [];
        }

        if (r.trace !== null) {
            // output only when every target gets the same params (a move or a fan-out, not a split of items)
            const first = pairs[0]?.params;
            this._trace(r, token, le, kind, t0, message, ports, pairs.every((p): boolean => p.params === first) ? first : undefined);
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
        const produced: Token[] = [];

        this._remove(r, token);

        const count = pairs.length;

        for (let index = 0; index < count; index++) {
            const pair = pairs[index];
            const frame: ScopeFrame = {split: splitId, index: index, count: count};
            let scope: ScopeFrame[];

            // no concat / spread: literal for the common flat split, else slice + push
            if (token.scope.length === 0) {
                scope = [frame];
            } else {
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

    /**
     * Put a token on a target.
     * @param {RunState} r
     * @param {Token} token
     * @param {CompiledTarget} target
     * @param {Params} params
     * @param {ScopeFrame[]} scope
     * @param {boolean} isNew token not yet in state.tokens
     * @returns {Token[]}
     */
    protected _place(r: RunState, token: Token, target: CompiledTarget, params: Params, scope: ScopeFrame[], isNew: boolean): Token[] {
        if ('target' in target) {
            return this._handoff(r, token, target, params, isNew);
        }

        const le = r.lw.entries[target.entry];

        token.entry = le.c.id;
        token.port = target.port;
        token.params = params as Record<string, unknown>;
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

    /**
     * A token arrives at a join entry.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @returns {Token[]}
     */
    protected _joinArrive(r: RunState, token: Token, le: LoadedEntry): Token[] {
        const frame = token.scope.at(-1);
        const split = frame?.split ?? `solo:${token.id}`;
        let bySplit = r.joins.get(split);

        if (bySplit === undefined) {
            bySplit = new Map<string, {key: string; js: JoinState;}>();
            r.joins.set(split, bySplit);
        }

        let slot = bySplit.get(le.c.id);

        if (slot === undefined) {
            const k = `${le.c.id}|${split}`;
            const stored = r.state.joins[k] as JoinState | undefined;

            if (stored !== undefined) {
                slot = {key: k, js: stored};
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
            bySplit.set(le.c.id, {key: key, js: js});
        }

        js.received++;

        if (js.done) {
            this._trace(r, token, le, 'join', this._now(), 'absorbed');

            if (js.count !== null && js.received >= js.count) {
                this._joinDrop(r, key, js);
            }

            return [];
        }

        js.arrived.push({token: token.id, index: frame?.index ?? 0, params: token.params});

        const decision = (le.handler?.join as NonNullable<NonNullable<LoadedEntry['handler']>['join']>)(
            {arrived: js.arrived, received: js.received, count: js.count, timedOut: false, now: r.now},
            le.c.config
        );

        return this._joinDecide(r, key, js, le, decision);
    }

    /**
     * Apply a join decision.
     * @param {RunState} r
     * @param {string} key
     * @param {JoinState} js
     * @param {LoadedEntry} le
     * @param {JoinDecision} decision
     * @returns {Token[]}
     */
    protected _joinDecide(r: RunState, key: string, js: JoinState, le: LoadedEntry, decision: JoinDecision): Token[] {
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
        } else if (decision.rest === 'cancel') {
            this._joinDrop(r, key, js);
            this._cancelScope(r, js.split);
        }

        const token = this._newToken(le.c.id, Ports.IN, decision.params, [...js.scope]);

        r.state.tokens.push(token);

        return this._emit(r, token, le, [{port: decision.port, params: decision.params}], false, 'join', this._now());
    }

    /**
     * Cancel all tokens and joins inside a split scope.
     * @param {RunState} r
     * @param {string} split
     */
    protected _cancelScope(r: RunState, split: string): void {
        for (const token of r.state.tokens) {
            if (!r.removed.has(token) && token.scope.some((f: ScopeFrame): boolean => f.split === split)) {
                this._remove(r, token);
                this._trace(r, token, null, 'cancel', this._now());
            }
        }

        for (const [key, js] of Object.entries(r.state.joins)) {
            if (js.scope.some((f: ScopeFrame): boolean => f.split === split)) {
                this._joinDrop(r, key, js);
            }
        }
    }

    /**
     * Time passed (await): read the clock on the next step.
     * @param {RunState} r
     */
    protected _clockStale(r: RunState): void {
        r.clockSteps = WorkflowRuntime.CLOCK_EVERY;
    }

    /**
     * Delete a join state (process state and run cache).
     * @param {RunState} r
     * @param {string} key
     * @param {JoinState} js
     */
    protected _joinDrop(r: RunState, key: string, js: JoinState): void {
        delete r.state.joins[key];
        r.joins.get(js.split)?.delete(js.entry);
    }

    /**
     * Cross-workflow edge: the token ends here, a new process starts at the target entry (run after this run).
     * @param {RunState} r
     * @param {Token} token
     * @param {object} target
     * @param {Params} params
     * @param {boolean} isNew
     * @returns {Token[]}
     */
    protected _handoff(r: RunState, token: Token, target: {workflow: string | null; target: string;}, params: Params, isNew: boolean): Token[] {
        let workflow: LoadedWorkflow | null = null;

        if (target.workflow === null) {
            for (const id of this._workflows.keys()) {
                const lw = this._loaded(id);

                if (lw !== null && lw.byId.has(target.target)) {
                    workflow = lw;
                    break;
                }
            }
        } else {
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

    /**
     * Sub-process (Q5).
     * @param {RunState} r
     * @param {string} workflow
     * @param {Params} params
     * @param {SubprocessOptions} options
     * @returns {ProcessState|Promise<ProcessState>}
     */
    protected _subprocess(r: RunState, workflow: string, params?: Params, options: SubprocessOptions = {}): ProcessState | Promise<ProcessState> {
        const create: CreateOptions = {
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
            return loader(workflow, options.version).then(async(): Promise<ProcessState> => this._spawnChild(r, workflow, create));
        }

        return this._spawnChild(r, workflow, create);
    }

    /**
     * Create and run a child process.
     * @param {RunState} r
     * @param {string} workflow
     * @param {CreateOptions} create
     * @returns {ProcessState|Promise<ProcessState>}
     */
    protected _spawnChild(r: RunState, workflow: string, create: CreateOptions): ProcessState | Promise<ProcessState> {
        const child = this.create(workflow, create);

        if (r.sync) {
            this.runSync(child, undefined, this._childOptions(r));
            this._options.onSpawn?.(child, r.state);

            return child;
        }

        return this.run(child, undefined, this._childOptions(r)).then((c: ProcessState): ProcessState => {
            this._options.onSpawn?.(c, r.state);
            return c;
        });
    }

    /**
     * Error of a step: retry, error port or stop.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @param {unknown} error
     * @param {number} t0
     */
    protected _fail(r: RunState, token: Token, le: LoadedEntry, error: unknown, t0: number): void {
        const {retry, onError} = le.c.settings;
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
            token.stop = {reason: StopReason.wait, at: this._now(), message: `retry ${token.attempt}/${retry.max}`, error: serialized};
            token.wait = {until: this._now() + delay, event: null, port: null, timeoutPort: null};

            return;
        }

        if (onError === EntryOnError.port && le.out.has(Ports.ERROR)) {
            const params = {...token.params, error: {name: serialized.name, message: serialized.message}};

            this._schedule(r, this._emit(r, token, le, [{port: Ports.ERROR, params: params}], false, 'error', t0));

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

    /**
     * End a token.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry} le
     * @param {Params} params
     * @param {boolean} terminate
     * @param {number} t0
     * @param {string} [outcome] the End's outcome (the last End reached wins, like the result)
     */
    protected _end(r: RunState, token: Token, le: LoadedEntry, params: Params, terminate: boolean, t0: number, outcome?: string): void {
        this._remove(r, token);
        r.state.result = {...params};

        if (outcome === undefined) {
            delete r.state.outcome;
        } else {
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

    /**
     * Stop a token.
     * @param {RunState} r
     * @param {Token} token
     * @param {StopReason} reason
     * @param {string} message
     * @param {StopError} error
     */
    protected _stop(r: RunState, token: Token, reason: StopReason, message?: string, error?: StopError): void {
        token.status = TokenStatus.stopped;
        token.stop = {reason: reason, at: this._now()};

        if (message !== undefined) {
            token.stop.message = message;
        }

        if (error !== undefined) {
            token.stop.error = error;
        }

        this._trace(r, token, r.lw.byId.get(token.entry) ?? null, 'stop', this._now(), `${reason}${message === undefined ? '' : `: ${message}`}`);
    }

    /**
     * Mark a token as removed.
     * @param {RunState} r
     * @param {Token} token
     */
    protected _remove(r: RunState, token: Token): void {
        r.removed.add(token);
    }

    /**
     * Push tokens so that the first one runs next.
     * @param {RunState} r
     * @param {Token[]} tokens
     */
    protected _schedule(r: RunState, tokens: readonly Token[]): void {
        for (let i = tokens.length - 1; i >= 0; i--) {
            r.stack.push(tokens[i]);
        }
    }

    /**
     * Tokens of the process not removed.
     * @param {RunState} r
     * @returns {number}
     */
    protected _activeTokens(r: RunState): number {
        return r.state.tokens.length - r.removed.size;
    }

    /**
     * Trace record.
     * @param {RunState} r
     * @param {Token} token
     * @param {LoadedEntry|null} le
     * @param {string} kind
     * @param {number} t0
     * @param {string} message
     * @param {string[]} ports
     */
    protected _trace(r: RunState, token: Token, le: LoadedEntry | null, kind: string, t0: number, message?: string, ports?: string[], output?: Params): void {
        if (r.trace === null) {
            return;
        }

        const now = this._now();
        const record: TraceRecord = {at: now, token: token.id, entry: le?.c.id ?? token.entry, type: le?.c.type ?? '', kind: kind, ms: now - t0};

        if (message !== undefined) {
            record.message = message;
        }

        if (ports !== undefined) {
            record.ports = ports;
        }

        if (r.traceParams) {
            // copies (secrets turn into "[redacted]" through their toJSON)
            record.params = JSON.parse(JSON.stringify(token.params)) as Record<string, unknown>;

            if (output !== undefined) {
                record.output = JSON.parse(JSON.stringify(output)) as Record<string, unknown>;
            }
        }

        r.trace.push(record);

        // drop the oldest records in batches, _finish() cuts to the exact limit
        const limit = this._traceLimit();

        if (r.trace.length > limit * 1.25) {
            r.trace.splice(0, r.trace.length - limit);
        }
    }

    /**
     * Max. records of a process trace.
     * @returns {number}
     */
    protected _traceLimit(): number {
        return this._options.traceLimit ?? WorkflowRuntime.TRACE_LIMIT;
    }

    /**
     * Finish a run: compact tokens, stats, status.
     * @param {RunState} r
     */
    protected _finish(r: RunState): void {
        const {state} = r;
        const now = this._now();

        if (r.removed.size > 0) {
            state.tokens = state.tokens.filter((t: Token): boolean => !r.removed.has(t));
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

    /**
     * Status and wakeAt from the tokens.
     * @param {ProcessState} state
     */
    protected _refresh(state: ProcessState): void {
        const now = this._now();
        let wakeAt: number | null = null;
        let ready = false;
        let waiting = false;
        let failed = false;
        const due = (at: number): void => {
            wakeAt = wakeAt === null ? at : Math.min(wakeAt, at);
        };

        for (const token of state.tokens) {
            const reason = token.stop?.reason;

            if (token.status === TokenStatus.ready || this._autoResume(token)) {
                ready = true;
                due(now);
            } else if (reason === StopReason.wait || reason === StopReason.remote) {
                waiting = true;

                if (token.wait?.until !== null && token.wait?.until !== undefined) {
                    due(token.wait.until);
                }

                if (token.remote?.deadline !== undefined && token.remote.result === undefined) {
                    due(token.remote.deadline);
                }
            } else if (reason === StopReason.error || reason === StopReason['node-missing']) {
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

        if (state.tokens.length === 0 && Object.values(state.joins).every((js: JoinState): boolean => js.done)) {
            state.status = ProcessStatus.ended;
            state.stats.ended ??= now;
            state.joins = {};
        } else if (failed && !ready && !waiting) {
            state.status = ProcessStatus.failed;
        } else {
            state.status = ProcessStatus.waiting;
        }
    }

    /**
     * Token is due at run start.
     * @param {Token} token
     * @param {number} now
     * @returns {boolean}
     */
    protected _due(token: Token, now: number): boolean {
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

    /**
     * Forget the pending remote request of a token (cancelled on its node, a late result is ignored).
     * @param {Token} token
     */
    protected _dropRemote(token: Token): void {
        if (token.remote === null) {
            return;
        }

        const {node, request} = token.remote;

        token.remote = null;
        this._options.remote?.cancel?.(node, request).catch((e: unknown): void => this._logger.warning(`remote cancel failed: ${String(e)}`));
    }

    /**
     * Stopped by a per-run limit or an aborted run: resumes on the next run.
     * @param {Token} token
     * @returns {boolean}
     */
    protected _autoResume(token: Token): boolean {
        const reason = token.stop?.reason;

        return token.status === TokenStatus.stopped &&
            (reason === StopReason.guard || reason === StopReason.aborted) &&
            AUTO_RESUME.has(token.stop?.message ?? '');
    }

    /**
     * New token.
     * @param {string} entry
     * @param {string} port
     * @param {Params} params
     * @param {ScopeFrame[]} scope
     * @returns {Token}
     */
    protected _newToken(entry: string, port: string, params: Params, scope: ScopeFrame[]): Token {
        return {
            id: this._tokenId(),
            entry: entry,
            port: port,
            params: params as Record<string, unknown>,
            status: TokenStatus.ready,
            scope: scope,
            attempt: 0,
            stop: null,
            wait: null,
            breakpointPassed: false,
            remote: null
        };
    }

    /**
     * Options for child processes.
     * @param {RunState} r
     * @returns {RunOptions}
     */
    protected _childOptions(r: RunState): RunOptions {
        const options: RunOptions = {};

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

    /**
     * Q4: rethrow the first entry error.
     * @param {RunState} r
     */
    protected _throwOnError(r: RunState): void {
        if (r.opts.throwOnError === true && r.hasError) {
            throw new RuntimeException(`Entry error: ${WorkflowRuntime._serializeError(r.error).message}`, RuntimeException.STEP_ERROR, {cause: r.error});
        }
    }

    /**
     * Throw if the process is in a run.
     * @param {ProcessState} state
     */
    protected _assertIdle(state: ProcessState): void {
        if (this._running.has(state)) {
            throw new RuntimeException(`Process "${state.id}" is running`, RuntimeException.ALREADY_RUNNING);
        }
    }

    /**
     * Loaded workflow version (latest without a version).
     * @param {string} id
     * @param {number} version
     * @returns {LoadedWorkflow|null}
     */
    protected _loaded(id: string, version?: number): LoadedWorkflow | null {
        const versions = this._workflows.get(id);

        if (versions === undefined) {
            return null;
        }

        if (version !== undefined) {
            return versions.get(version) ?? null;
        }

        let latest: LoadedWorkflow | null = null;

        for (const lw of versions.values()) {
            if (latest === null || lw.wf.version > latest.wf.version) {
                latest = lw;
            }
        }

        return latest;
    }

    /**
     * Loaded version of a compiled workflow, loads it if needed.
     * @param {CompiledWorkflow} wf
     * @returns {LoadedWorkflow}
     */
    protected _loadedOrLoad(wf: CompiledWorkflow): LoadedWorkflow {
        const loaded = this._loaded(wf.id, wf.version);

        if (loaded !== null && loaded.wf.hash === wf.hash) {
            return loaded;
        }

        this.load(wf);

        return this._loaded(wf.id, wf.version) as LoadedWorkflow;
    }

    /**
     * Workflow version of a process (autoAdopt: the latest).
     * @param {ProcessState} state
     * @returns {LoadedWorkflow}
     */
    protected _workflowFor(state: ProcessState): LoadedWorkflow {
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
            throw new RuntimeException(
                `Workflow "${state.workflow}" version ${state.version} changed (hash ${lw.wf.hash}, process ${state.hash}), save it as a new version`,
                RuntimeException.HASH_MISMATCH
            );
        }

        return lw;
    }

    /**
     * Adopt a version.
     * @param {ProcessState} state
     * @param {CompiledWorkflow} target
     * @param {Record<string, string>} mapping
     * @param {boolean} force apply also if not ok (tokens on missing entries stop with node-missing)
     * @returns {AdoptReport}
     */
    protected _adopt(state: ProcessState, target: CompiledWorkflow, mapping: Record<string, string>, force: boolean): AdoptReport {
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
                token.stop = {reason: StopReason['node-missing'], at: now, message: `entry "${token.entry}" not in version ${target.version}`};
                continue;
            }

            token.entry = le.c.id;

            if (!le.c.inputs.includes(token.port)) {
                token.port = le.c.inputs[0] ?? Ports.IN;
            }
        }

        const joins: Record<string, JoinState> = {};

        for (const js of Object.values(state.joins)) {
            const le = next.byId.get(mapping[js.entry] ?? js.entry);

            if (le?.handler?.join === undefined) {
                // collected tokens can not be joined any more: back to tokens, stopped on the old entry
                for (const arrival of js.arrived) {
                    const token = this._newToken(js.entry, Ports.IN, arrival.params, [...js.scope, {split: js.split, index: arrival.index, count: js.count}]);

                    token.status = TokenStatus.stopped;
                    token.stop = {reason: StopReason['node-missing'], at: now, message: `join "${js.entry}" not in version ${target.version}`};
                    state.tokens.push(token);
                }

                continue;
            }

            joins[`${le.c.id}|${js.split}`] = {...js, entry: le.c.id};
        }

        state.joins = joins;
        state.version = target.version;
        state.hash = target.hash;
        this._refresh(state);

        return {...report, ok: true};
    }

    /**
     * Value is a thenable.
     * @param {unknown} value
     * @returns {boolean}
     */
    protected static _isThenable(value: unknown): value is PromiseLike<unknown> {
        return typeof value === 'object' && value !== null && typeof (value as {then?: unknown;}).then === 'function';
    }

    /**
     * Serialize an error for TokenStop.
     * @param {unknown} e
     * @returns {StopError}
     */
    protected static _serializeError(e: unknown): StopError {
        if (e instanceof Error) {
            const err: StopError = {name: e.name, message: e.message};
            const code = (e as {code?: unknown;}).code;

            if (e.stack !== undefined) {
                err.stack = e.stack;
            }

            if (typeof code === 'string' || typeof code === 'number') {
                err.code = code;
            }

            return err;
        }

        return {name: 'Error', message: String(e)};
    }

}