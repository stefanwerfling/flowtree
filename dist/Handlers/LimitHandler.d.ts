import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, LimitFrom, type LimitConfig, type ParamSpec } from '../Schemas/index.js';
export declare class LimitHandler implements EntryHandler<LimitConfig> {
    static readonly TYPE = "Limit";
    readonly type = "Limit";
    readonly version = 1;
    readonly category = "list";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        count: import("vts").NumberSchema;
        from: import("vts").OptionalSchema<import("vts").EnumSchema<LimitFrom>>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: LimitConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: LimitConfig): LimitConfig;
    run(_ctx: RunContext, params: Params, config: LimitConfig): StepResult;
}
