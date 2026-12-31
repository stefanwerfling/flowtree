// New: options and reports of the token runtime
import type {Logger} from '../Core/Logger/Logger.js';
import type {ProcessState} from '../Schemas/index.js';
import type {CredentialProvider} from '../Spi/CredentialProvider.js';
import type {CapabilityIndex, ExecutionRouter} from '../Spi/ExecutionRouter.js';
import type {RemoteExecutor} from '../Spi/RemoteExecutor.js';
import type {EntryHandlerRegistry} from './EntryHandlerRegistry.js';
import type {Limits} from './Limits.js';
import type {Params} from './Params.js';

/**
 * Options of WorkflowRuntime.
 */
export type RuntimeOptions = {

    /**
     * Handlers, default a registry with the basic handlers.
     */
    handlers?: EntryHandlerRegistry;

    /**
     * Limits of the runtime (below workflow settings and run options).
     */
    limits?: Partial<Limits>;

    /**
     * Max. records of a process trace, the oldest are dropped (default WorkflowRuntime.TRACE_LIMIT = 1000).
     */
    traceLimit?: number;

    /**
     * Clock (Unix ms), injectable for tests.
     */
    now?: () => number;

    /**
     * Id generator for processes and tokens, default crypto.randomUUID().
     */
    idGenerator?: () => string;

    /**
     * Id of this node: owner of new processes, credential scope, routing target "self". Default "local".
     */
    nodeId?: string;
    logger?: Logger;

    /**
     * Router, default none (everything local, unknown types can not be loaded).
     */
    router?: ExecutionRouter;

    /**
     * Executor for steps the router sends to other nodes.
     */
    remote?: RemoteExecutor;

    /**
     * Entry types available on other nodes (compile without a local handler), e.g. the PlacementRouter.
     */
    capabilities?: CapabilityIndex;

    /**
     * Vault of this node (RunContext.credentials).
     */
    credentials?: CredentialProvider;

    /**
     * Global data sent with remote steps: none (default) or all.
     */
    remoteGlobal?: 'none' | 'all';

    /**
     * Fire-and-forget remote steps (execute()): without a result after this many ms the step fails with code
     * REMOTE_TIMEOUT (retry / error port). Entries with settings.timeout use timeout + remoteGraceMs instead.
     * Default: no deadline (the token waits until complete(), retry() or cancel()).
     */
    remoteTimeoutMs?: number;

    /**
     * Added to settings.timeout for the deadline of a remote step (network, queueing), default 10000.
     */
    remoteGraceMs?: number;

    /**
     * Child processes that do not end are kept (onSpawn) and handlers may wait for them (ProcessEngine sets it).
     */
    persistentChildren?: boolean;

    /**
     * Called for every child process the runtime created and ran (sub-process, cross-workflow edge).
     * Without a ProcessStore (step 4) this is the only way to keep the child state.
     */
    onSpawn?: (child: ProcessState, parent: ProcessState) => void;

    /**
     * Load a workflow that is not loaded yet before a sub-process of it starts (async runs only; the ProcessEngine
     * loads it from its store).
     */
    loadWorkflow?: (id: string, version?: number) => Promise<void>;
};

/**
 * Options of WorkflowRuntime.run().
 */
export type RunOptions = {
    signal?: AbortSignal;

    /**
     * Q1: given params win (default) or stored params win.
     */
    merge?: 'given-wins' | 'stored-wins';

    /**
     * Q4: rethrow the first entry error after the run (RuntimeException STEP_ERROR, cause = the error).
     */
    throwOnError?: boolean;

    /**
     * R2: an entry error stops the whole process (the other ready tokens stop with reason aborted).
     */
    failFast?: boolean;

    /**
     * Q7: off, steps, steps with input/output params; default the trace setting of the workflow (off).
     */
    trace?: boolean | 'params';
    limits?: Partial<Limits>;
};

/**
 * Options of WorkflowRuntime.create().
 */
export type CreateOptions = {
    id?: string;

    /**
     * Definition version, default the latest loaded.
     */
    version?: number;

    /**
     * Entry id of the first token, default the first start entry.
     */
    start?: string;
    params?: Params;
    meta?: Record<string, unknown>;
    global?: Record<string, unknown>;
    tenant?: string | null;
    triggerSource?: string | null;
    parentId?: string | null;
    rootId?: string | null;
};

/**
 * Token in an adopt report.
 */
export type AdoptTokenReport = {

    /**
     * Token id, or the join key for collected tokens of a join.
     */
    token: string;
    entry: string;
    target: string | null;
    reason?: 'missing' | 'port-changed' | 'join-changed';
};

/**
 * Report of adoptCheck() / adopt() (A2, "Übernehmen").
 */
export type AdoptReport = {

    /**
     * adoptCheck: would apply without further mapping; adopt: applied.
     */
    ok: boolean;
    from: number;
    to: number;
    tokens: AdoptTokenReport[];
    migrations: {entry: string; fromVersion: number; toVersion: number;}[];
};