import { type EndConfig, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class EndHandler implements EntryHandler<EndConfig> {
    readonly type = "End";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        terminate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        outcome: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    run(_ctx: RunContext, params: Params, config: EndConfig): StepResult;
}
