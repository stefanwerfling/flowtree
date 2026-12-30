import type { JoinState, ProcessState, RemoteStepRequest, Token, TraceRecord } from '../Schemas/index.js';
import type { CredentialAccess } from '../Spi/CredentialProvider.js';
import type { StepInfo } from '../Spi/ExecutionRouter.js';
import type { CompiledEntry, CompiledTarget, CompiledWorkflow } from './CompiledWorkflow.js';
import type { EntryInfo } from './EntryHandler.js';
import type { AnyEntryHandler } from './EntryHandlerRegistry.js';
import type { GlobalData } from './GlobalData.js';
import type { Limits } from './Limits.js';
import type { RunOptions } from './RuntimeOptions.js';
export type LoadedEntry = {
    readonly index: number;
    readonly c: CompiledEntry;
    readonly handler: AnyEntryHandler | null;
    readonly step: StepInfo;
    readonly info: EntryInfo;
    readonly out: ReadonlyMap<string, readonly CompiledTarget[]>;
    readonly noCredentials: CredentialAccess | null;
};
export type LoadedWorkflow = {
    readonly wf: CompiledWorkflow;
    readonly entries: readonly LoadedEntry[];
    readonly byId: ReadonlyMap<string, LoadedEntry>;
};
export type RunState = {
    readonly state: ProcessState;
    lw: LoadedWorkflow;
    readonly limits: Limits;
    readonly opts: RunOptions;
    readonly sync: boolean;
    readonly stack: Token[];
    readonly removed: Set<Token>;
    readonly began: number;
    steps: number;
    readonly global: GlobalData;
    readonly trace: TraceRecord[] | null;
    readonly traceParams: boolean;
    hasError: boolean;
    error: unknown;
    readonly spawned: ProcessState[];
    readonly dispatch: {
        node: string;
        request: RemoteStepRequest;
    }[];
    halt: boolean;
    now: number;
    clockSteps: number;
    joins: Map<string, Map<string, {
        key: string;
        js: JoinState;
    }>>;
};
