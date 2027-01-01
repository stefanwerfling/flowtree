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
export declare enum WebhookMethod {
    'GET' = "GET",
    'POST' = "POST",
    'PUT' = "PUT",
    'PATCH' = "PATCH",
    'DELETE' = "DELETE"
}
export declare enum WebhookAuth {
    'none' = "none",
    'header' = "header",
    'basic' = "basic"
}
export declare enum WebhookResponse {
    'immediately' = "immediately",
    'end' = "end",
    'respond' = "respond"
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
export declare const SchemaWebhookConfig: import("vts").ObjectSchema<{
    path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    method: import("vts").OptionalSchema<import("vts").EnumSchema<WebhookMethod>>;
    auth: import("vts").OptionalSchema<import("vts").EnumSchema<WebhookAuth>>;
    response: import("vts").OptionalSchema<import("vts").EnumSchema<WebhookResponse>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type WebhookConfig = ExtractSchemaResultType<typeof SchemaWebhookConfig>;
export declare const SchemaRespondWebhookConfig: import("vts").ObjectSchema<{
    status: import("vts").OptionalSchema<import("vts").NumberSchema>;
    headers: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    bodyFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    text: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type RespondWebhookConfig = ExtractSchemaResultType<typeof SchemaRespondWebhookConfig>;
export declare const SchemaWebhookResponseData: import("vts").ObjectSchema<{
    status: import("vts").NumberSchema;
    headers: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    body: import("vts").OptionalSchema<import("vts").UnknownSchema>;
}>;
export type WebhookResponseData = ExtractSchemaResultType<typeof SchemaWebhookResponseData>;
export declare const SchemaErrorTriggerConfig: import("vts").ObjectSchema<{
    workflows: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type ErrorTriggerConfig = ExtractSchemaResultType<typeof SchemaErrorTriggerConfig>;
