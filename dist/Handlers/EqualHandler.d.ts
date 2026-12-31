import { type EqualConfig, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class EqualHandler implements EntryHandler<EqualConfig> {
    readonly type = "Equal";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        checkField: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        checkValue: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    run(_ctx: RunContext, params: Params, config: EqualConfig): StepResult;
}
