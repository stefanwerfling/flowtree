import { type FieldToConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class FieldToHandler implements EntryHandler<FieldToConfig> {
    readonly type = "FieldTo";
    readonly version = 1;
    readonly category = "data";
    readonly configSchema: import("vts").ObjectSchema<{
        fieldTo: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: FieldToConfig, input: readonly ParamSpec[]): ParamSpec[];
    run(_ctx: RunContext, params: Params, config: FieldToConfig): StepResult;
}
