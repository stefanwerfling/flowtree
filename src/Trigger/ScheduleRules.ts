// New: rules of the Schedule entry -> next run
import {type ScheduleConfig, type ScheduleRule, ScheduleUnit} from '../Schemas/index.js';
import {CronExpression} from './CronExpression.js';
import {ZonedTime} from './ZonedTime.js';

/**
 * Allowed range of a number in a rule.
 */
type Range = {min: number; max: number;};

/**
 * ScheduleRules - turns the rules of a Schedule into cron expressions (like the Schedule Trigger of n8n and the
 * cronjobs of the PHP original) and finds the next run:
 *
 * - seconds: every N seconds (from the full minute), minutes: every N minutes at second s (from the full hour),
 * - hours: every N hours at minute m (from midnight), days: every N days at h:m (from the 1st of the month),
 * - weeks: on the weekdays at h:m, months: every N months on day d at h:m (months without day d are skipped),
 * - cron: an own expression.
 */
export class ScheduleRules {

    /**
     * Interval ranges per unit.
     * @protected
     */
    protected static readonly _INTERVALS: Partial<Record<ScheduleUnit, Range>> = {
        [ScheduleUnit.seconds]: {min: 1, max: 59},
        [ScheduleUnit.minutes]: {min: 1, max: 59},
        [ScheduleUnit.hours]: {min: 1, max: 23},
        [ScheduleUnit.days]: {min: 1, max: 31},
        [ScheduleUnit.months]: {min: 1, max: 12}
    };

    /**
     * Cron expression of a rule.
     * @param {ScheduleRule} rule
     * @returns {string}
     */
    public static toCron(rule: ScheduleRule): string {
        const n = rule.interval ?? 1;
        const step = (value: number): string => value === 1 ? '*' : `*/${value}`;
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
                const days = [...new Set(rule.weekdays ?? [1])].sort((a: number, b: number): number => a - b);

                return `${s} ${m} ${h} * * ${days.length === 0 ? '1' : days.join(',')}`;
            }

            case ScheduleUnit.months:
                return `${s} ${m} ${h} ${rule.day ?? 1} ${step(n)} *`;

            case ScheduleUnit.cron:
            default:
                return rule.cron ?? '';
        }
    }

    /**
     * Problems of a config (empty: valid).
     * @param {ScheduleConfig} config
     * @returns {string[]}
     */
    public static check(config: ScheduleConfig): string[] {
        const issues: string[] = [];

        if (config.rules.length === 0) {
            issues.push('rules: add at least one rule');
        }

        if (config.timezone !== undefined && !ZonedTime.isZone(config.timezone)) {
            issues.push(`timezone: unknown time zone "${config.timezone}"`);
        }

        config.rules.forEach((rule: ScheduleRule, index: number): void => {
            const at = `rules[${index}]`;
            const range = (name: string, value: number | undefined, r: Range): void => {
                if (value !== undefined && (!Number.isInteger(value) || value < r.min || value > r.max)) {
                    issues.push(`${at}.${name}: ${value} is out of ${r.min}-${r.max}`);
                }
            };

            const interval = ScheduleRules._INTERVALS[rule.every];

            if (interval !== undefined) {
                range('interval', rule.interval, interval);
            }

            range('second', rule.second, {min: 0, max: 59});
            range('minute', rule.minute, {min: 0, max: 59});
            range('hour', rule.hour, {min: 0, max: 23});
            range('day', rule.day, {min: 1, max: 31});

            for (const weekday of rule.weekdays ?? []) {
                range('weekdays', weekday, {min: 0, max: 6});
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

    /**
     * Next run after a time (the earliest of all rules).
     * @param {ScheduleConfig} config
     * @param {number} after Unix ms
     * @returns {number|null} null: no rule runs again
     */
    public static next(config: ScheduleConfig, after: number): number | null {
        let next: number | null = null;

        for (const rule of config.rules) {
            let at: number | null;

            try {
                at = new CronExpression(ScheduleRules.toCron(rule)).next(after, config.timezone);
            } catch {
                continue;
            }

            if (at !== null && (next === null || at < next)) {
                next = at;
            }
        }

        return next;
    }

    /**
     * The next runs (for a preview).
     * @param {ScheduleConfig} config
     * @param {number} after
     * @param {number} count
     * @returns {number[]}
     */
    public static upcoming(config: ScheduleConfig, after: number, count: number): number[] {
        const list: number[] = [];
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