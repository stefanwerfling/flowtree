import { Vts } from 'vts';
import { SchemaRecordUnknown, SchemaRecordString } from '../Workflow/Common.js';
export var ScheduleUnit;
(function (ScheduleUnit) {
    ScheduleUnit["seconds"] = "seconds";
    ScheduleUnit["minutes"] = "minutes";
    ScheduleUnit["hours"] = "hours";
    ScheduleUnit["days"] = "days";
    ScheduleUnit["weeks"] = "weeks";
    ScheduleUnit["months"] = "months";
    ScheduleUnit["cron"] = "cron";
})(ScheduleUnit || (ScheduleUnit = {}));
export var WebhookMethod;
(function (WebhookMethod) {
    WebhookMethod["GET"] = "GET";
    WebhookMethod["POST"] = "POST";
    WebhookMethod["PUT"] = "PUT";
    WebhookMethod["PATCH"] = "PATCH";
    WebhookMethod["DELETE"] = "DELETE";
})(WebhookMethod || (WebhookMethod = {}));
export var WebhookAuth;
(function (WebhookAuth) {
    WebhookAuth["none"] = "none";
    WebhookAuth["header"] = "header";
    WebhookAuth["basic"] = "basic";
})(WebhookAuth || (WebhookAuth = {}));
export var WebhookResponse;
(function (WebhookResponse) {
    WebhookResponse["immediately"] = "immediately";
    WebhookResponse["end"] = "end";
    WebhookResponse["respond"] = "respond";
})(WebhookResponse || (WebhookResponse = {}));
export const SchemaScheduleRule = Vts.object({
    every: Vts.enum(ScheduleUnit),
    interval: Vts.optional(Vts.number({ description: 'Units between runs (seconds, minutes, hours, days, months; default 1)' })),
    second: Vts.optional(Vts.number({ description: 'Second of the minute (seconds rules excluded, default 0)' })),
    minute: Vts.optional(Vts.number({ description: 'Minute of the hour (hours, days, weeks, months; default 0)' })),
    hour: Vts.optional(Vts.number({ description: 'Hour of the day (days, weeks, months; default 0)' })),
    weekdays: Vts.optional(Vts.array(Vts.number({ description: 'Weekdays, 0 = Sunday (weeks)' }))),
    day: Vts.optional(Vts.number({ description: 'Day of the month (months, default 1; months without that day are skipped)' })),
    cron: Vts.optional(Vts.string({ description: 'Cron expression: [second] minute hour day month weekday' })),
}, {
    description: 'One rule of a schedule: every N units or a cron expression',
});
export const SchemaScheduleConfig = Vts.object({
    rules: Vts.array(SchemaScheduleRule),
    timezone: Vts.optional(Vts.string({ description: 'IANA time zone, e.g. Europe/Berlin (default: the node)' })),
    params: Vts.optional(SchemaRecordUnknown),
}, {
    description: 'Config of Schedule (starts a process by time rules)',
});
export const SchemaWebhookConfig = Vts.object({
    path: Vts.string({ description: 'Path below the hook URL of the workflow, may hold :params, e.g. orders/:id' }),
    method: Vts.optional(Vts.enum(WebhookMethod)),
    auth: Vts.optional(Vts.enum(WebhookAuth)),
    response: Vts.optional(Vts.enum(WebhookResponse)),
    timeout: Vts.optional(Vts.number({ description: 'Seconds the caller waits for end / respond (default 30)' })),
}, {
    description: 'Config of Webhook (an HTTP call starts a process)',
});
export const SchemaRespondWebhookConfig = Vts.object({
    status: Vts.optional(Vts.number({ description: 'HTTP status (default 200)' })),
    headers: Vts.optional(SchemaRecordString),
    bodyFrom: Vts.optional(Vts.string({ description: 'Param path of the body (default: all params)' })),
    text: Vts.optional(Vts.string({ description: 'Text body with placeholders instead of bodyFrom' })),
}, {
    description: 'Config of RespondWebhook (answers the webhook call that started the process)',
});
export const SchemaWebhookResponseData = Vts.object({
    status: Vts.number({ description: 'HTTP status' }),
    headers: SchemaRecordString,
    body: Vts.optional(Vts.unknown()),
}, {
    description: 'Answer of a webhook call (set by RespondWebhook)',
});
export const SchemaErrorTriggerConfig = Vts.object({
    workflows: Vts.optional(Vts.array(Vts.string({ description: 'Only failures of these workflow ids (default: all other workflows)' }))),
}, {
    description: 'Config of ErrorTrigger (started when a process of another workflow fails)',
});
//# sourceMappingURL=Trigger.js.map