import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ParamType, SchemaScheduleConfig } from '../Schemas/index.js';
import { ScheduleRules } from '../Trigger/ScheduleRules.js';
import { TriggerFilter } from './TriggerFilter.js';
export class ScheduleHandler {
    static TYPE = 'Schedule';
    static AT = 'schedule.at';
    type = ScheduleHandler.TYPE;
    version = 1;
    category = 'trigger';
    start = true;
    configSchema = SchemaScheduleConfig;
    configHints = [
        { path: 'rules', label: 'Rules' },
        { path: 'timezone', label: 'Time zone' },
        { path: 'params', label: 'Start values' },
        { path: 'filter', label: 'Filter' }
    ];
    docs = [
        'Starts a process on a schedule: every N seconds, minutes, hours, days or months, on weekdays, or by a cron',
        'expression. Several rules add up. Runs missed while the node was down are not repeated.',
        '',
        '**Values:** the start values of the config and `schedule.at` (planned time).',
        '',
        'With a *Filter* (rules like a Condition on these values) a due run starts only when the filter holds.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        const fromConfig = Object.entries(config.params ?? {}).flatMap(([key, value]) => ParamSpecs.fromValue(key, value));
        return ParamSpecs.set(input, ...fromConfig, { path: ScheduleHandler.AT, type: ParamType.date, label: 'Planned time' });
    }
    compile(config) {
        const issues = [...ScheduleRules.check(config), ...TriggerFilter.issues(config.filter)];
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=ScheduleHandler.js.map