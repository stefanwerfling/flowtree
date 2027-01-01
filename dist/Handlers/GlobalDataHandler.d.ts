import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type GlobalDataConfig, GlobalDataMode, type ParamSpec } from '../Schemas/index.js';
export declare class GlobalDataHandler implements EntryHandler<GlobalDataConfig> {
    static readonly TYPE = "GlobalData";
    static readonly GLOBAL = "data.";
    readonly type = "GlobalData";
    readonly version = 1;
    readonly category = "data";
    readonly configSchema: import("vts").ObjectSchema<{
        mode: import("vts").EnumSchema<GlobalDataMode>;
        values: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: GlobalDataConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: GlobalDataConfig): GlobalDataConfig;
    run(ctx: RunContext, params: Params, config: GlobalDataConfig): StepResult;
}
