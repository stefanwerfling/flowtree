import type { Schema } from 'vts';
import type { Logger } from '../Core/Logger/Logger.js';
import type { ConfigFieldHint, JoinArrival, ParamSpec, ProcessState, ScopeFrame, TokenWait } from '../Schemas/index.js';
import type { CredentialAccess } from '../Spi/CredentialProvider.js';
import type { Params } from './Params.js';
import type { StepResult } from './StepResult.js';
export type PortDefinition = {
    name: string;
    label?: string;
    description?: string;
};
export type HandlerCredential = {
    name: string;
    type: string;
    required?: boolean;
};
export type EntryInfo = {
    readonly workflow: string;
    readonly id: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly name: string | null;
};
export type CompileScope = {
    anchor(name: string): string | null;
};
export type ProcessView = Readonly<Pick<ProcessState, 'id' | 'workflow' | 'version' | 'tenant' | 'parentId' | 'rootId' | 'meta'>>;
export type TokenView = {
    readonly id: string;
    readonly port: string;
    readonly attempt: number;
    readonly scope: readonly ScopeFrame[];
    readonly resumed?: Readonly<TokenWait>;
};
export type GlobalAccess = {
    get(key: string): unknown;
    has(key: string): boolean;
    set(key: string, value: unknown): void;
    delete(key: string): void;
};
export type SubprocessOptions = {
    version?: number;
    start?: string;
};
export type RunContext = {
    readonly process: ProcessView;
    readonly token: TokenView;
    readonly entry: EntryInfo;
    readonly signal: AbortSignal;
    readonly deadline: number | null;
    readonly global: GlobalAccess;
    readonly credentials: CredentialAccess;
    readonly logger: Logger;
    readonly remote: boolean;
    readonly persistent: boolean;
    now(): number;
    subprocess(workflow: string, params?: Params, options?: SubprocessOptions): ProcessState | Promise<ProcessState>;
};
export type JoinView = {
    readonly arrived: readonly JoinArrival[];
    readonly received: number;
    readonly count: number | null;
    readonly timedOut: boolean;
    readonly now: number;
};
export type JoinDecision = {
    kind: 'wait';
    deadline?: number | null;
} | {
    kind: 'emit';
    port: string;
    params: Params;
    rest: 'cancel' | 'continue';
};
export type EntryHandler<C = Record<string, unknown>> = {
    readonly type: string;
    readonly version: number;
    readonly category?: string;
    readonly description?: string;
    readonly start?: boolean;
    readonly split?: boolean;
    readonly ownerOnly?: boolean;
    readonly configSchema?: Schema<C>;
    readonly credentials?: readonly HandlerCredential[];
    readonly configHints?: readonly ConfigFieldHint[];
    readonly docs?: string;
    inputs?(config: C): readonly PortDefinition[];
    outputs(config: C): readonly PortDefinition[];
    params?(config: C, input: readonly ParamSpec[], port: string): readonly ParamSpec[];
    migrate?(config: unknown, fromVersion: number): unknown;
    compile?(config: C, entry: EntryInfo, scope: CompileScope): C;
    anchor?(config: C): string | null;
    jumpTo?(config: C): string | null;
    run(ctx: RunContext, params: Params, config: C): StepResult | Promise<StepResult>;
    join?(view: JoinView, config: C): JoinDecision;
};
