import { ConditionOperator, type SwitchCase, type SwitchConfig, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class SwitchHandler implements EntryHandler<SwitchConfig> {
    readonly type = "Switch";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        cases: import("vts").ArraySchema<import("vts").ObjectSchema<{
            port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            match: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionMatch>>;
            rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
                value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
                valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
                match: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionMatch>>;
                rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                    op: import("vts").EnumSchema<ConditionOperator>;
                    value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
                    valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
                }>>>;
            }>>>;
        }>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(config: SwitchConfig): readonly PortDefinition[];
    compile(config: SwitchConfig): SwitchConfig;
    static matches(params: Params, config: SwitchConfig, c: SwitchCase): boolean;
    run(_ctx: RunContext, params: Params, config: SwitchConfig): StepResult;
}
