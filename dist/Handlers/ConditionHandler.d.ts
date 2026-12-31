import { type ConditionConfig, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class ConditionHandler implements EntryHandler<ConditionConfig> {
    readonly type = "Condition";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        op: import("vts").EnumSchema<import("../Schemas/index.js").ConditionOperator>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    outputs(): readonly PortDefinition[];
    run(_ctx: RunContext, params: Params, config: ConditionConfig): StepResult;
}
