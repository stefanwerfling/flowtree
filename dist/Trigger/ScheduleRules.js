import { ScheduleUnit } from '../Schemas/index.js';
import { CronExpression } from './CronExpression.js';
import { ZonedTime } from './ZonedTime.js';
export class ScheduleRules {
    static _INTERVALS = {
        [ScheduleUnit.seconds]: { min: 1, max: 59 },
        [ScheduleUnit.minutes]: { min: 1, max: 59 },
        [ScheduleUnit.hours]: { min: 1, max: 23 },
        [ScheduleUnit.days]: { min: 1, max: 31 },
        [ScheduleUnit.months]: { min: 1, max: 12 }
    };
    static toCron(rule) {
        const n = rule.interval ?? 1;
        const step = (value) => value === 1 ? '*' : `*/${value}`;
        const s = rule.second ?? 0;
        const m = rule.minute ?? 0;
        const h = rule.hour ?? 0;
        switch (rule.every) {
            case ScheduleUnit.seconds:
                return `${step(n)} * * * * *`;
            case ScheduleUnit.minutes:
                return `${s} ${step(n)} * * * *`;
            case ScheduleUnit.hours:
                return `${s} ${m} ${step(n)} * * *`;
            case ScheduleUnit.days:
                return `${s} ${m} ${h} ${step(n)} * *`;
            case ScheduleUnit.weeks: {
                const days = [...new Set(rule.weekdays ?? [1])].sort((a, b) => a - b);
                return `${s} ${m} ${h} * * ${days.length === 0 ? '1' : days.join(',')}`;
            }
            case ScheduleUnit.months:
                return `${s} ${m} ${h} ${rule.day ?? 1} ${step(n)} *`;
            case ScheduleUnit.cron:
            default:
                return rule.cron ?? '';
        }
    }
    static check(config) {
        const issues = [];
        if (config.rules.length === 0) {
            issues.push('rules: add at least one rule');
        }
        if (config.timezone !== undefined && !ZonedTime.isZone(config.timezone)) {
            issues.push(`timezone: unknown time zone "${config.timezone}"`);
        }
        config.rules.forEach((rule, index) => {
            const at = `rules[${index}]`;
            const range = (name, value, r) => {
                if (value !== undefined && (!Number.isInteger(value) || value < r.min || value > r.max)) {
                    issues.push(`${at}.${name}: ${value} is out of ${r.min}-${r.max}`);
                }
            };
            const interval = ScheduleRules._INTERVALS[rule.every];
            if (interval !== undefined) {
                range('interval', rule.interval, interval);
            }
            range('second', rule.second, { min: 0, max: 59 });
            range('minute', rule.minute, { min: 0, max: 59 });
            range('hour', rule.hour, { min: 0, max: 23 });
            range('day', rule.day, { min: 1, max: 31 });
            for (const weekday of rule.weekdays ?? []) {
                range('weekdays', weekday, { min: 0, max: 6 });
            }
            if (rule.every === ScheduleUnit.cron && (rule.cron ?? '').trim() === '') {
                issues.push(`${at}.cron: enter a cron expression`);
                return;
            }
            const problem = CronExpression.check(ScheduleRules.toCron(rule));
            if (problem !== null) {
                issues.push(`${at}: ${problem}`);
            }
        });
        return issues;
    }
    static next(config, after) {
        let next = null;
        for (const rule of config.rules) {
            let at;
            try {
                at = new CronExpression(ScheduleRules.toCron(rule)).next(after, config.timezone);
            }
            catch {
                continue;
            }
            if (at !== null && (next === null || at < next)) {
                next = at;
            }
        }
        return next;
    }
    static upcoming(config, after, count) {
        const list = [];
        let from = after;
        while (list.length < count) {
            const at = ScheduleRules.next(config, from);
            if (at === null) {
                break;
            }
            list.push(at);
            from = at;
        }
        return list;
    }
}
//# sourceMappingURL=ScheduleRules.js.map