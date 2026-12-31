import { type SwitchConfig, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class SwitchHandler implements EntryHandler<SwitchConfig> {
    readonly type = "Switch";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        cases: import("vts").ArraySchema<import("vts").ObjectSchema<{
            port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            value: import("vts").UnknownSchema;
        }>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(config: SwitchConfig): readonly PortDefinition[];
    run(_ctx: RunContext, params: Params, config: SwitchConfig): StepResult;
}
