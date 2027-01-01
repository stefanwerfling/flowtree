import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type MaxTryConfig, type ParamSpec } from '../Schemas/index.js';
export declare class MaxTryHandler implements EntryHandler<MaxTryConfig> {
    static readonly TYPE = "MaxTry";
    static readonly GLOBAL = "maxtry.";
    readonly type = "MaxTry";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        max: import("vts").NumberSchema;
        name: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        keep: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: MaxTryConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: MaxTryConfig): MaxTryConfig;
    run(ctx: RunContext, params: Params, config: MaxTryConfig): StepResult;
}
