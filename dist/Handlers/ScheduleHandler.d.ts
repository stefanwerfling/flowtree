import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type ParamSpec, type ScheduleConfig } from '../Schemas/index.js';
export declare class ScheduleHandler implements EntryHandler<ScheduleConfig> {
    static readonly TYPE = "Schedule";
    static readonly AT = "schedule.at";
    readonly type = "Schedule";
    readonly version = 1;
    readonly category = "trigger";
    readonly start = true;
    readonly configSchema: import("vts").ObjectSchema<{
        rules: import("vts").ArraySchema<import("vts").ObjectSchema<{
            every: import("vts").EnumSchema<import("../Schemas/index.js").ScheduleUnit>;
            interval: import("vts").OptionalSchema<import("vts").NumberSchema>;
            second: import("vts").OptionalSchema<import("vts").NumberSchema>;
            minute: import("vts").OptionalSchema<import("vts").NumberSchema>;
            hour: import("vts").OptionalSchema<import("vts").NumberSchema>;
            weekdays: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").NumberSchema>>;
            day: import("vts").OptionalSchema<import("vts").NumberSchema>;
            cron: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        }>>;
        timezone: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
        filter: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            op: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionOperator>>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            match: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").ConditionMatch>>;
            rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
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
            }>>>;
        }>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: ScheduleConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: ScheduleConfig): ScheduleConfig;
    run(_ctx: RunContext, params: Params): StepResult;
}
