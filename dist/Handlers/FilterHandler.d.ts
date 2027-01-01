import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type FilterConfig, type ParamSpec } from '../Schemas/index.js';
export declare class FilterHandler implements EntryHandler<FilterConfig> {
    static readonly TYPE = "Filter";
    readonly type = "Filter";
    readonly version = 1;
    readonly category = "list";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        match: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionMatch>>;
        rules: import("vts").ArraySchema<import("vts").ObjectSchema<{
            field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            op: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionOperator>>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            match: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionMatch>>;
            rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                op: import("vts").EnumSchema<import("../Schemas/index.js").ConditionOperator>;
                value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
                valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            }>>>;
        }>>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        removed: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: FilterConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: FilterConfig): FilterConfig;
    run(_ctx: RunContext, params: Params, config: FilterConfig): StepResult;
}
