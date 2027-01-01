// New: handler API of the token runtime (behaviour behind an entry type)
import type {Schema} from 'vts';
import type {Logger} from '../Core/Logger/Logger.js';
import type {ConfigFieldHint, JoinArrival, ParamSpec, ProcessState, ScopeFrame, TokenWait} from '../Schemas/index.js';
import type {CredentialAccess} from '../Spi/CredentialProvider.js';
import type {Params} from './Params.js';
import type {StepResult} from './StepResult.js';

/**
 * Port of an entry.
 */
export type PortDefinition = {
    name: string;
    label?: string;
    description?: string;
};

/**
 * Credential an entry handler needs (resolved in step 4, CredentialProvider).
 */
export type HandlerCredential = {
    name: string;
    type: string;
    required?: boolean;
};

/**
 * Static info of a compiled entry.
 */
export type EntryInfo = {
    readonly workflow: string;
    readonly id: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly name: string | null;
};

/**
 * Workflow-wide lookups for EntryHandler.compile().
 */
export type CompileScope = {

    /**
     * Entry id of the Anchor with this name (EntryHandler.anchor), null if there is none.
     */
    anchor(name: string): string | null;
};

/**
 * Process data visible to handlers (no tokens).
 */
export type ProcessView = Readonly<Pick<ProcessState, 'id' | 'workflow' | 'version' | 'tenant' | 'parentId' | 'rootId' | 'meta'>>;

/**
 * Token data visible to handlers.
 */
export type TokenView = {
    readonly id: string;
    readonly port: string;
    readonly attempt: number;
    readonly scope: readonly ScopeFrame[];

    /**
     * Set when the entry runs again after a wait (WaitOptions.rerun): that wait, e.g. its task. Not stored.
     */
    readonly resumed?: Readonly<TokenWait>;
};

/**
 * Process global data (R3: last write wins).
 */
export type GlobalAccess = {
    get(key: string): unknown;
    has(key: string): boolean;
    set(key: string, value: unknown): void;
    delete(key: string): void;
};

/**
 * Options of RunContext.subprocess().
 */
export type SubprocessOptions = {
    version?: number;
    start?: string;
};

/**
 * Context of one step.
 */
export type RunContext = {
    readonly process: ProcessView;
    readonly token: TokenView;
    readonly entry: EntryInfo;

    /**
     * Aborted on run abort or entry timeout (async handlers).
     */
    readonly signal: AbortSignal;

    /**
     * Unix ms, the earliest of the limits (null = none).
     */
    readonly deadline: number | null;
    readonly global: GlobalAccess;

    /**
     * Credentials of the entry, resolved on the executing node (values as Secret).
     */
    readonly credentials: CredentialAccess;
    readonly logger: Logger;

    /**
     * Executed on another node than the process owner (global is a read-only snapshot, no subprocess()).
     */
    readonly remote: boolean;

    /**
     * Child processes that do not end are kept (ProcessEngine): a handler may wait for them.
     */
    readonly persistent: boolean;

    /**
     * Clock of the runtime (Unix ms).
     */
    now(): number;

    /**
     * Create and run a child process (Q5: the parent decides what to do with its state).
     * Sync while the parent runs with runSync(), else a Promise.
     */
    subprocess(workflow: string, params?: Params, options?: SubprocessOptions): ProcessState | Promise<ProcessState>;
};

/**
 * What a join entry sees on an arrival or a timeout.
 */
export type JoinView = {

    /**
     * Arrived tokens not yet emitted, in arrival order.
     */
    readonly arrived: readonly JoinArrival[];

    /**
     * Tokens received for this split (also absorbed ones).
     */
    readonly received: number;

    /**
     * Expected tokens (null = unknown).
     */
    readonly count: number | null;

    /**
     * Called because the join deadline passed.
     */
    readonly timedOut: boolean;

    /**
     * Unix ms.
     */
    readonly now: number;
};

/**
 * Decision of a join.
 * - wait: keep collecting (deadline: Unix ms of the join timeout, only taken on the first decision)
 * - emit: one token leaves the join on `port`, the split scope is closed; rest: what happens to the other tokens of
 *   the split (cancel: removed, continue: they run on and are absorbed when they arrive) (A1)
 */
export type JoinDecision =
    {kind: 'wait'; deadline?: number | null;} |
    {kind: 'emit'; port: string; params: Params; rest: 'cancel' | 'continue';};

/**
 * Handler of an entry type. Several versions of a type may be registered (typeVersion).
 */
export type EntryHandler<C = Record<string, unknown>> = {

    /**
     * Registered type name.
     */
    readonly type: string;

    /**
     * Handler version (EntryDefinition.typeVersion).
     */
    readonly version: number;

    /**
     * UI grouping.
     */
    readonly category?: string;
    readonly description?: string;

    /**
     * Entry can start a process (trigger).
     */
    readonly start?: boolean;

    /**
     * Entry may emit several tokens (Step.split): a join after it needs only one incoming edge.
     */
    readonly split?: boolean;

    /**
     * Always run on the node that owns the process, never routed to another node (e.g. user tasks: they live where
     * the users are).
     */
    readonly ownerOnly?: boolean;

    /**
     * Config schema (vts), validated by the compiler with vts SchemaCompiler: compiling freezes the schema, so it
     * must not be changed after the handler is registered.
     */
    readonly configSchema?: Schema<C>;
    readonly credentials?: readonly HandlerCredential[];

    /**
     * UI hints of config fields (readable labels, param path pickers, placeholder text, durations, tables): forms are
     * generated from `configSchema`, the hints give labels and choose better widgets than free text for some fields.
     */
    readonly configHints?: readonly ConfigFieldHint[];

    /**
     * Documentation of the entry type for the editor (markdown subset: paragraphs, `**bold**`, `*italic*`, `code`,
     * lists with `- `), English.
     */
    readonly docs?: string;

    /**
     * Input ports, default [in].
     */
    inputs?(config: C): readonly PortDefinition[];

    /**
     * Output ports, may depend on the config.
     */
    outputs(config: C): readonly PortDefinition[];

    /**
     * Design-time params leaving on output `port`, given the params arriving (`WorkflowParams`, value pickers of a
     * UI). Default: unchanged. Params that are new or changed get this entry as `source` from the analysis. Must not
     * throw for an incomplete config.
     */
    params?(config: C, input: readonly ParamSpec[], port: string): readonly ParamSpec[];

    /**
     * Migrate a config written for an older handler version.
     */
    migrate?(config: unknown, fromVersion: number): unknown;

    /**
     * Precompute the config once per compiled entry (structured-cloneable result). The scope resolves names of the
     * workflow (anchors of Jump entries).
     */
    compile?(config: C, entry: EntryInfo, scope: CompileScope): C;

    /**
     * Name under which Jump entries reach this entry (Anchor), null for none. Names are unique per workflow.
     */
    anchor?(config: C): string | null;

    /**
     * Name of the Anchor this entry continues at (Jump), null for none: the design-time analysis (WorkflowParams)
     * treats it like an edge.
     */
    jumpTo?(config: C): string | null;

    /**
     * Execute one step. Sync handlers return directly (no Promise).
     */
    run(ctx: RunContext, params: Params, config: C): StepResult | Promise<StepResult>;

    /**
     * Join entries only: called for every arriving token and on the join timeout (instead of run()).
     */
    join?(view: JoinView, config: C): JoinDecision;
};