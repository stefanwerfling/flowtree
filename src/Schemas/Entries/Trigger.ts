import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordUnknown, SchemaRecordString} from '../Workflow/Common.js';

/**
 * Enum ScheduleUnit
 */
export enum ScheduleUnit {
    'seconds' = 'seconds',
    'minutes' = 'minutes',
    'hours' = 'hours',
    'days' = 'days',
    'weeks' = 'weeks',
    'months' = 'months',
    'cron' = 'cron',
}

/**
 * Enum WebhookMethod
 */
export enum WebhookMethod {
    'GET' = 'GET',
    'POST' = 'POST',
    'PUT' = 'PUT',
    'PATCH' = 'PATCH',
    'DELETE' = 'DELETE',
}

/**
 * Enum WebhookAuth
 */
export enum WebhookAuth {
    'none' = 'none',
    'header' = 'header',
    'basic' = 'basic',
}

/**
 * Enum WebhookResponse
 */
export enum WebhookResponse {
    'immediately' = 'immediately',
    'end' = 'end',
    'respond' = 'respond',
}

/**
 * Schema of ScheduleRule
 * One rule of a schedule: every N units or a cron expression
 */
export const SchemaScheduleRule = Vts.object({
    every: Vts.enum(ScheduleUnit),
    interval: Vts.optional(Vts.number({description: 'Units between runs (seconds, minutes, hours, days, months; default 1)'})),
    second: Vts.optional(Vts.number({description: 'Second of the minute (seconds rules excluded, default 0)'})),
    minute: Vts.optional(Vts.number({description: 'Minute of the hour (hours, days, weeks, months; default 0)'})),
    hour: Vts.optional(Vts.number({description: 'Hour of the day (days, weeks, months; default 0)'})),
    weekdays: Vts.optional(Vts.array(Vts.number({description: 'Weekdays, 0 = Sunday (weeks)'}))),
    day: Vts.optional(Vts.number({description: 'Day of the month (months, default 1; months without that day are skipped)'})),
    cron: Vts.optional(Vts.string({description: 'Cron expression: [second] minute hour day month weekday'})),
}, {
    description: 'One rule of a schedule: every N units or a cron expression',
});

/**
 * Type of schema ScheduleRule
 */
export type ScheduleRule = ExtractSchemaResultType<typeof SchemaScheduleRule>;

/**
 * Schema of ScheduleConfig
 * Config of Schedule (starts a process by time rules)
 */
export const SchemaScheduleConfig = Vts.object({
    rules: Vts.array(SchemaScheduleRule),
    timezone: Vts.optional(Vts.string({description: 'IANA time zone, e.g. Europe/Berlin (default: the node)'})),
    params: Vts.optional(SchemaRecordUnknown),
}, {
    description: 'Config of Schedule (starts a process by time rules)',
});

/**
 * Type of schema ScheduleConfig
 */
export type ScheduleConfig = ExtractSchemaResultType<typeof SchemaScheduleConfig>;

/**
 * Schema of WebhookConfig
 * Config of Webhook (an HTTP call starts a process)
 */
export const SchemaWebhookConfig = Vts.object({
    path: Vts.string({description: 'Path below the hook URL of the workflow, may hold :params, e.g. orders/:id'}),
    method: Vts.optional(Vts.enum(WebhookMethod)),
    auth: Vts.optional(Vts.enum(WebhookAuth)),
    response: Vts.optional(Vts.enum(WebhookResponse)),
    timeout: Vts.optional(Vts.number({description: 'Seconds the caller waits for end / respond (default 30)'})),
}, {
    description: 'Config of Webhook (an HTTP call starts a process)',
});

/**
 * Type of schema WebhookConfig
 */
export type WebhookConfig = ExtractSchemaResultType<typeof SchemaWebhookConfig>;

/**
 * Schema of RespondWebhookConfig
 * Config of RespondWebhook (answers the webhook call that started the process)
 */
export const SchemaRespondWebhookConfig = Vts.object({
    status: Vts.optional(Vts.number({description: 'HTTP status (default 200)'})),
    headers: Vts.optional(SchemaRecordString),
    bodyFrom: Vts.optional(Vts.string({description: 'Param path of the body (default: all params)'})),
    text: Vts.optional(Vts.string({description: 'Text body with placeholders instead of bodyFrom'})),
}, {
    description: 'Config of RespondWebhook (answers the webhook call that started the process)',
});

/**
 * Type of schema RespondWebhookConfig
 */
export type RespondWebhookConfig = ExtractSchemaResultType<typeof SchemaRespondWebhookConfig>;

/**
 * Schema of WebhookResponseData
 * Answer of a webhook call (set by RespondWebhook)
 */
export const SchemaWebhookResponseData = Vts.object({
    status: Vts.number({description: 'HTTP status'}),
    headers: SchemaRecordString,
    body: Vts.optional(Vts.unknown()),
}, {
    description: 'Answer of a webhook call (set by RespondWebhook)',
});

/**
 * Type of schema WebhookResponseData
 */
export type WebhookResponseData = ExtractSchemaResultType<typeof SchemaWebhookResponseData>;

/**
 * Schema of ErrorTriggerConfig
 * Config of ErrorTrigger (started when a process of another workflow fails)
 */
export const SchemaErrorTriggerConfig = Vts.object({
    workflows: Vts.optional(Vts.array(Vts.string({description: 'Only failures of these workflow ids (default: all other workflows)'}))),
}, {
    description: 'Config of ErrorTrigger (started when a process of another workflow fails)',
});

/**
 * Type of schema ErrorTriggerConfig
 */
export type ErrorTriggerConfig = ExtractSchemaResultType<typeof SchemaErrorTriggerConfig>;