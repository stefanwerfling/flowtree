import { type WaitConfig, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class WaitHandler implements EntryHandler<WaitConfig> {
    readonly type = "Wait";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        seconds: import("vts").OptionalSchema<import("vts").NumberSchema>;
        until: import("vts").OptionalSchema<import("vts").NumberSchema>;
        event: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(config: WaitConfig): readonly PortDefinition[];
    run(ctx: RunContext, _params: Params, config: WaitConfig): StepResult;
}
