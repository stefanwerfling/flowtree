// New: cron expressions of the Schedule entry
import {ZonedTime} from './ZonedTime.js';

/**
 * A cron field: allowed values, and whether it was "*".
 */
type CronField = {
    values: readonly number[];
    any: boolean;
};

/**
 * Range and names of a field.
 */
type FieldSpec = {
    name: string;
    min: number;
    max: number;
    names?: readonly string[];
};

/**
 * CronExpression - "[second] minute hour day month weekday" with lists (1,5), ranges (1-5), steps (*\/15, 1-30/2)
 * and names (JAN, MON). Weekday 0 and 7 are Sunday. Day and weekday both restricted: either matches (as in cron).
 * Times are wall clock times of a time zone; a time in a daylight saving gap is skipped.
 */
export class CronExpression {

    /**
     * Days searched for the next time (5 years: e.g. 29 February).
     */
    public static readonly SEARCH_DAYS = 366 * 5;

    /**
     * Fields in order.
     * @protected
     */
    protected static readonly _FIELDS: readonly FieldSpec[] = [
        {name: 'second', min: 0, max: 59},
        {name: 'minute', min: 0, max: 59},
        {name: 'hour', min: 0, max: 23},
        {name: 'day', min: 1, max: 31},
        {name: 'month', min: 1, max: 12, names: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']},
        {name: 'weekday', min: 0, max: 7, names: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']}
    ];

    protected readonly _second: CronField;
    protected readonly _minute: CronField;
    protected readonly _hour: CronField;
    protected readonly _day: CronField;
    protected readonly _month: CronField;
    protected readonly _weekday: CronField;

    /**
     * Parse (throws on an invalid expression).
     * @param {string} expression 5 fields (second 0) or 6 fields
     */
    public constructor(public readonly expression: string) {
        const parts = expression.trim().split(/\s+/u);

        if (parts.length === 5) {
            parts.unshift('0');
        }

        if (parts.length !== 6) {
            throw new Error(`cron "${expression}": 5 or 6 fields expected, got ${parts.length}`);
        }

        const fields = parts.map((part: string, index: number): CronField => CronExpression._field(part, CronExpression._FIELDS[index]));

        this._second = fields[0];
        this._minute = fields[1];
        this._hour = fields[2];
        this._day = fields[3];
        this._month = fields[4];

        // 7 is Sunday too
        const weekday = fields[5];

        this._weekday = {any: weekday.any, values: [...new Set(weekday.values.map((v: number): number => v % 7))].sort((a, b): number => a - b)};
    }

    /**
     * Check an expression.
     * @param {string} expression
     * @returns {string|null} the problem, null: valid
     */
    public static check(expression: string): string | null {
        try {
            // eslint-disable-next-line no-new
            new CronExpression(expression);
            return null;
        } catch (e) {
            return e instanceof Error ? e.message : String(e);
        }
    }

    /**
     * Does a day match (month, day / weekday)?
     * @param {number} year
     * @param {number} month
     * @param {number} day
     * @returns {boolean}
     */
    public matchesDay(year: number, month: number, day: number): boolean {
        if (!this._month.values.includes(month)) {
            return false;
        }

        const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
        const dayOk = this._day.values.includes(day);
        const weekdayOk = this._weekday.values.includes(weekday);

        if (this._day.any && this._weekday.any) {
            return true;
        }

        if (this._day.any) {
            return weekdayOk;
        }

        if (this._weekday.any) {
            return dayOk;
        }

        return dayOk || weekdayOk;
    }

    /**
     * Next time after a time.
     * @param {number} after Unix ms
     * @param {string} [zone] IANA zone
     * @returns {number|null} Unix ms, null: none in the next years (e.g. 31 February)
     */
    public next(after: number, zone?: string): number | null {
        const start = ZonedTime.wall(after, zone);
        let date = Date.UTC(start.year, start.month - 1, start.day);

        for (let i = 0; i < CronExpression.SEARCH_DAYS; i++, date += 86400000) {
            const d = new Date(date);
            const year = d.getUTCFullYear();
            const month = d.getUTCMonth() + 1;
            const day = d.getUTCDate();

            if (!this.matchesDay(year, month, day)) {
                continue;
            }

            const first = i === 0;

            for (const hour of this._hour.values) {
                if (first && hour < start.hour) {
                    continue;
                }

                for (const minute of this._minute.values) {
                    if (first && hour === start.hour && minute < start.minute) {
                        continue;
                    }

                    for (const second of this._second.values) {
                        if (first && hour === start.hour && minute === start.minute && second <= start.second) {
                            continue;
                        }

                        const at = ZonedTime.toUtc(year, month, day, hour, minute, second, zone);

                        if (at !== null && at > after) {
                            return at;
                        }
                    }
                }
            }
        }

        return null;
    }

    /**
     * Parse one field.
     * @param {string} raw
     * @param {FieldSpec} spec
     * @returns {CronField}
     * @protected
     */
    protected static _field(raw: string, spec: FieldSpec): CronField {
        // "?" (no specific value) as "*"
        const text = raw === '?' ? '*' : raw;
        const values = new Set<number>();
        const value = (item: string): number => {
            const upper = item.toUpperCase();
            const named = spec.names?.indexOf(upper) ?? -1;

            if (named !== -1) {
                return named + (spec.name === 'month' ? 1 : 0);
            }

            if (!/^\d+$/u.test(item)) {
                throw new Error(`cron ${spec.name}: "${item}" is not a number`);
            }

            const n = Number(item);

            if (n < spec.min || n > spec.max) {
                throw new Error(`cron ${spec.name}: ${n} is out of ${spec.min}-${spec.max}`);
            }

            return n;
        };

        for (const part of text.split(',')) {
            if (part === '') {
                throw new Error(`cron ${spec.name}: empty list item`);
            }

            const [range, stepText] = part.split('/');
            let step = 1;

            if (stepText !== undefined) {
                if (!/^\d+$/u.test(stepText) || Number(stepText) === 0) {
                    throw new Error(`cron ${spec.name}: invalid step "${stepText}"`);
                }

                step = Number(stepText);
            }

            let from: number;
            let to: number;

            if (range === '*') {
                from = spec.min;
                to = spec.name === 'weekday' ? 6 : spec.max;
            } else if (range.includes('-')) {
                const [a, b] = range.split('-');

                from = value(a);
                to = value(b);

                if (from > to) {
                    throw new Error(`cron ${spec.name}: range ${range} goes backwards`);
                }
            } else {
                from = value(range);
                // "5/15": from 5 to the end
                to = stepText === undefined ? from : spec.max;
            }

            for (let n = from; n <= to; n += step) {
                values.add(n);
            }
        }

        return {values: [...values].sort((a: number, b: number): number => a - b), any: text === '*'};
    }

}