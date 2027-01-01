import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type ErrorTriggerConfig, type ParamSpec } from '../Schemas/index.js';
export declare class ErrorTriggerHandler implements EntryHandler<ErrorTriggerConfig> {
    static readonly TYPE = "ErrorTrigger";
    static readonly FAILED = "failed";
    readonly type = "ErrorTrigger";
    readonly version = 1;
    readonly category = "trigger";
    readonly start = true;
    readonly configSchema: import("vts").ObjectSchema<{
        workflows: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(_config: ErrorTriggerConfig, input: readonly ParamSpec[]): ParamSpec[];
    run(_ctx: RunContext, params: Params): StepResult;
}
