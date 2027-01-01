import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordUnknown} from '../Workflow/Common.js';
import {SchemaConditionConfig} from './Basic.js';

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
    filter: Vts.optional(SchemaConditionConfig),
}, {
    description: 'Config of Schedule (starts a process by time rules)',
});

/**
 * Type of schema ScheduleConfig
 */
export type ScheduleConfig = ExtractSchemaResultType<typeof SchemaScheduleConfig>;

/**
 * Schema of ErrorTriggerConfig
 * Config of ErrorTrigger (started when a process of another workflow fails)
 */
export const SchemaErrorTriggerConfig = Vts.object({
    workflows: Vts.optional(Vts.array(Vts.string({description: 'Only failures of these workflow ids (default: all other workflows)'}))),
    filter: Vts.optional(SchemaConditionConfig),
}, {
    description: 'Config of ErrorTrigger (started when a process of another workflow fails)',
});

/**
 * Type of schema ErrorTriggerConfig
 */
export type ErrorTriggerConfig = ExtractSchemaResultType<typeof SchemaErrorTriggerConfig>;