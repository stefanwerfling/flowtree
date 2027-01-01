import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type FieldsConfig, type ParamSpec } from '../Schemas/index.js';
export declare class FieldsHandler implements EntryHandler<FieldsConfig> {
    static readonly TYPE = "Fields";
    readonly type = "Fields";
    readonly version = 1;
    readonly category = "data";
    readonly configSchema: import("vts").ObjectSchema<{
        rename: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        remove: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        keep: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: FieldsConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: FieldsConfig): FieldsConfig;
    run(_ctx: RunContext, params: Params, config: FieldsConfig): StepResult;
}
