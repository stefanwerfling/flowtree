// New: internal data of the token runtime (not exported from the package)
import type {JoinState, ProcessState, RemoteStepRequest, Token, TraceRecord} from '../Schemas/index.js';
import type {CredentialAccess} from '../Spi/CredentialProvider.js';
import type {StepInfo} from '../Spi/ExecutionRouter.js';
import type {CompiledEntry, CompiledTarget, CompiledWorkflow} from './CompiledWorkflow.js';
import type {EntryInfo} from './EntryHandler.js';
import type {AnyEntryHandler} from './EntryHandlerRegistry.js';
import type {GlobalData} from './GlobalData.js';
import type {Limits} from './Limits.js';
import type {RunOptions} from './RuntimeOptions.js';

/**
 * Compiled entry with its handler.
 */
export type LoadedEntry = {
    readonly index: number;
    readonly c: CompiledEntry;
    /**
     * Null: no local handler, the step must be routed to another node.
     */
    readonly handler: AnyEntryHandler | null;
    readonly step: StepInfo;
    readonly info: EntryInfo;
    readonly out: ReadonlyMap<string, readonly CompiledTarget[]>;

    /**
     * Shared ctx.credentials of an entry without credentials (no accessor per step).
     */
    readonly noCredentials: CredentialAccess | null;
};

/**
 * Loaded workflow version.
 */
export type LoadedWorkflow = {
    readonly wf: CompiledWorkflow;
    readonly entries: readonly LoadedEntry[];
    readonly byId: ReadonlyMap<string, LoadedEntry>;
};

/**
 * State of one run.
 */
export type RunState = {
    readonly state: ProcessState;
    lw: LoadedWorkflow;
    readonly limits: Limits;
    readonly opts: RunOptions;
    readonly sync: boolean;

    /**
     * Ready tokens, pop() = next (depth-first).
     */
    readonly stack: Token[];

    /**
     * Tokens removed during the run (compacted at the end).
     */
    readonly removed: Set<Token>;
    readonly began: number;
    steps: number;
    readonly global: GlobalData;
    readonly trace: TraceRecord[] | null;
    readonly traceParams: boolean;
    hasError: boolean;
    error: unknown;
    readonly spawned: ProcessState[];

    /**
     * Fire-and-forget remote steps, sent after the run.
     */
    readonly dispatch: {node: string; request: RemoteStepRequest;}[];
    halt: boolean;

    /**
     * Time of the current step (one clock read per step).
     */
    now: number;

    /**
     * Steps since the last clock read.
     */
    clockSteps: number;

    /**
     * Join states of this run by split id, then entry id (state.joins keys are built and hashed only once).
     */
    joins: Map<string, Map<string, {key: string; js: JoinState;}>>;
};