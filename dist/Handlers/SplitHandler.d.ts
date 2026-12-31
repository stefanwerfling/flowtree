import { type SplitConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class SplitHandler implements EntryHandler<SplitConfig> {
    readonly type = "Split";
    readonly version = 1;
    readonly category = "flow";
    readonly split = true;
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        batchSize: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: SplitConfig, input: readonly ParamSpec[], port: string): ParamSpec[];
    compile(config: SplitConfig): SplitConfig;
    run(_ctx: RunContext, params: Params, config: SplitConfig): StepResult;
}
