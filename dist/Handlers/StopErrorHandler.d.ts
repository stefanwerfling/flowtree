import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import type { StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type StopErrorConfig } from '../Schemas/index.js';
export declare class StopErrorHandler implements EntryHandler<StopErrorConfig> {
    static readonly TYPE = "StopError";
    readonly type = "StopError";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    compile(config: StopErrorConfig): StopErrorConfig;
    run(ctx: RunContext, params: Params, config: StopErrorConfig): StepResult;
}
