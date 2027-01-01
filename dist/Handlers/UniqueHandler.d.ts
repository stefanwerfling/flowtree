import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type ParamSpec, type UniqueConfig } from '../Schemas/index.js';
export declare class UniqueHandler implements EntryHandler<UniqueConfig> {
    static readonly TYPE = "Unique";
    readonly type = "Unique";
    readonly version = 1;
    readonly category = "list";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        paths: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        keepLast: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: UniqueConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: UniqueConfig): UniqueConfig;
    run(_ctx: RunContext, params: Params, config: UniqueConfig): StepResult;
}
