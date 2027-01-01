import { ExtractSchemaResultType } from 'vts';
export declare enum ScheduleUnit {
    'seconds' = "seconds",
    'minutes' = "minutes",
    'hours' = "hours",
    'days' = "days",
    'weeks' = "weeks",
    'months' = "months",
    'cron' = "cron"
}
export declare const SchemaScheduleRule: import("vts").ObjectSchema<{
    every: import("vts").EnumSchema<ScheduleUnit>;
    interval: import("vts").OptionalSchema<import("vts").NumberSchema>;
    second: import("vts").OptionalSchema<import("vts").NumberSchema>;
    minute: import("vts").OptionalSchema<import("vts").NumberSchema>;
    hour: import("vts").OptionalSchema<import("vts").NumberSchema>;
    weekdays: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").NumberSchema>>;
    day: import("vts").OptionalSchema<import("vts").NumberSchema>;
    cron: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type ScheduleRule = ExtractSchemaResultType<typeof SchemaScheduleRule>;
export declare const SchemaScheduleConfig: import("vts").ObjectSchema<{
    rules: import("vts").ArraySchema<import("vts").ObjectSchema<{
        every: import("vts").EnumSchema<ScheduleUnit>;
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
}>;
export type ScheduleConfig = ExtractSchemaResultType<typeof SchemaScheduleConfig>;
export declare const SchemaErrorTriggerConfig: import("vts").ObjectSchema<{
    workflows: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type ErrorTriggerConfig = ExtractSchemaResultType<typeof SchemaErrorTriggerConfig>;
