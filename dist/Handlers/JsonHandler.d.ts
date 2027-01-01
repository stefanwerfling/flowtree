import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type JsonConfig, JsonMode, type ParamSpec } from '../Schemas/index.js';
export declare class JsonHandler implements EntryHandler<JsonConfig> {
    static readonly TYPE = "Json";
    readonly type = "Json";
    readonly version = 1;
    readonly category = "data";
    readonly configSchema: import("vts").ObjectSchema<{
        mode: import("vts").EnumSchema<JsonMode>;
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        pretty: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: JsonConfig, input: readonly ParamSpec[], port: string): ParamSpec[];
    compile(config: JsonConfig): JsonConfig;
    run(_ctx: RunContext, params: Params, config: JsonConfig): StepResult;
}
