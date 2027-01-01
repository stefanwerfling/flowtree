// New: trigger entry Schedule (starts processes by time rules)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ParamType, type ParamSpec, SchemaScheduleConfig, type ScheduleConfig} from '../Schemas/index.js';
import {ScheduleRules} from '../Trigger/ScheduleRules.js';
import {TriggerFilter} from './TriggerFilter.js';

/**
 * Schedule - start entry the node starts by its rules (every N seconds ... months, weekdays, cron) in a time zone, like
 * the cronjobs of the PHP original. ProcessTriggers (ProcessEngine.triggers) starts it with the params of the config and
 * `schedule.at` (planned time, Unix ms); the host calls its tick() regularly. The entry itself passes the params on.
 */
export class ScheduleHandler implements EntryHandler<ScheduleConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Schedule';

    /**
     * Param of the planned time.
     */
    public static readonly AT = 'schedule.at';

    public readonly type = ScheduleHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'trigger';
    public readonly start = true;
    public readonly configSchema = SchemaScheduleConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'rules', label: 'Rules'},
        {path: 'timezone', label: 'Time zone'},
        {path: 'params', label: 'Start values'},
        {path: 'filter', label: 'Filter'}
    ];
    public readonly docs = [
        'Starts a process on a schedule: every N seconds, minutes, hours, days or months, on weekdays, or by a cron',
        'expression. Several rules add up. Runs missed while the node was down are not repeated.',
        '',
        '**Values:** the start values of the config and `schedule.at` (planned time).',
        '',
        'With a *Filter* (rules like a Condition on these values) a due run starts only when the filter holds.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    /**
     * Start values and the planned time.
     * @param {ScheduleConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: ScheduleConfig, input: readonly ParamSpec[]): ParamSpec[] {
        const fromConfig = Object.entries(config.params ?? {}).flatMap(([key, value]): ParamSpec[] => ParamSpecs.fromValue(key, value));

        return ParamSpecs.set(input, ...fromConfig, {path: ScheduleHandler.AT, type: ParamType.date, label: 'Planned time'});
    }

    /**
     * Check rules and time zone.
     * @param {ScheduleConfig} config
     * @returns {ScheduleConfig}
     */
    public compile(config: ScheduleConfig): ScheduleConfig {
        const issues = [...ScheduleRules.check(config), ...TriggerFilter.issues(config.filter)];

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

}