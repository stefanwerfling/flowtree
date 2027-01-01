import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type AnchorConfig, type ConfigFieldHint } from '../Schemas/index.js';
export declare class AnchorHandler implements EntryHandler<AnchorConfig> {
    static readonly TYPE = "Anchor";
    readonly type = "Anchor";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    anchor(config: AnchorConfig): string | null;
    compile(config: AnchorConfig): AnchorConfig;
    run(_ctx: RunContext, params: Params): StepResult;
}
