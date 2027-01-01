import { type ConditionConfig, type ConditionLeaf, ConditionMatch, type ConditionOperator, type ConditionRule, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
type Comparison = {
    field?: string;
    op?: ConditionOperator;
    value?: unknown;
    valueFrom?: string;
    ignoreCase?: boolean;
};
export declare class ConditionHandler implements EntryHandler<ConditionConfig> {
    readonly type = "Condition";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
        rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
            rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                op: import("vts").EnumSchema<ConditionOperator>;
                value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
                valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            }>>>;
        }>>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    compile(config: ConditionConfig): ConditionConfig;
    static issues(config: ConditionConfig): string[];
    static matches(params: Params, config: ConditionConfig): boolean;
    static test(params: Params, c: Comparison): boolean;
    static group(params: Params, match: ConditionMatch | undefined, rules: readonly (ConditionRule | ConditionLeaf)[]): boolean;
    run(_ctx: RunContext, params: Params, config: ConditionConfig): StepResult;
}
export {};
