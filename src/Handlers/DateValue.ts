// New: date helpers of the DateTime entry (ISO texts or Unix ms, wall clock of a time zone)
import {DateUnit} from '../Schemas/index.js';
import {type WallTime, ZonedTime} from '../Trigger/ZonedTime.js';

/**
 * DateValue - reads dates (Unix ms, numeric texts, ISO 8601 texts, `yyyy-MM-dd`, `dd.MM.yyyy [HH:mm[:ss]]`; texts
 * without offset are wall clock of the time zone), adds units on the wall clock (months and years keep the day or
 * use the last day of a shorter month), measures and rounds spans and formats with a pattern.
 */
export class DateValue {

    /**
     * Default time zone (not the zone of the host: results must not depend on where the node runs).
     */
    public static readonly UTC = 'UTC';

    /**
     * Milliseconds of the fixed units.
     */
    public static readonly UNIT_MS: Readonly<Record<string, number>> = {
        [DateUnit.milliseconds]: 1,
        [DateUnit.seconds]: 1000,
        [DateUnit.minutes]: 60000,
        [DateUnit.hours]: 3600000,
        [DateUnit.days]: 86400000,
        [DateUnit.weeks]: 604800000
    };

    /**
     * Pattern tokens, longest first.
     */
    public static readonly TOKENS = /yyyy|yy|MM|M|dd|d|HH|H|mm|m|ss|s|SSS|EEEE|EEE|'[^']*'/gu;

    /**
     * Weekday names (English, 0 = Sunday).
     */
    public static readonly WEEKDAYS: readonly string[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    /**
     * Read a date (null: not a date).
     * @param {unknown} value
     * @param {string} [zone] zone of texts without offset
     * @returns {number|null} Unix ms
     */
    public static parse(value: unknown, zone: string = DateValue.UTC): number | null {
        if (typeof value === 'number') {
            return Number.isFinite(value) ? value : null;
        }

        if (value instanceof Date) {
            return Number.isNaN(value.getTime()) ? null : value.getTime();
        }

        if (typeof value !== 'string') {
            return null;
        }

        const text = value.trim();

        if (/^-?\d+$/u.test(text)) {
            return Number(text);
        }

        const german = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/u.exec(text);

        if (german !== null) {
            return DateValue.fromWall(Number(german[3]), Number(german[2]), Number(german[1]), Number(german[4] ?? 0), Number(german[5] ?? 0), Number(german[6] ?? 0), 0, zone);
        }

        const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?)?(Z|[+-]\d{2}:?\d{2})?$/u.exec(text);

        if (iso === null) {
            return null;
        }

        if (iso[8] !== undefined) {
            const ms = Date.parse(text.replace(' ', 'T'));

            return Number.isNaN(ms) ? null : ms;
        }

        return DateValue.fromWall(Number(iso[1]), Number(iso[2]), Number(iso[3]), Number(iso[4] ?? 0), Number(iso[5] ?? 0), Number(iso[6] ?? 0),
            Number((iso[7] ?? '0').padEnd(3, '0')), zone);
    }

    /**
     * Unix ms of a wall clock time (a time in a daylight saving gap moves forward by the gap; invalid parts: null).
     * @param {number} year
     * @param {number} month
     * @param {number} day
     * @param {number} hour
     * @param {number} minute
     * @param {number} second
     * @param {number} ms
     * @param {string} [zone]
     * @returns {number|null}
     */
    public static fromWall(year: number, month: number, day: number, hour: number, minute: number, second: number, ms: number, zone: string = DateValue.UTC): number | null {
        if (month < 1 || month > 12 || day < 1 || day > ZonedTime.daysInMonth(year, month) || hour > 23 || minute > 59 || second > 59) {
            return null;
        }

        const exact = ZonedTime.toUtc(year, month, day, hour, minute, second, zone);

        if (exact !== null) {
            return exact + ms;
        }

        const asUtc = Date.UTC(year, month - 1, day, hour, minute, second);

        return asUtc - ZonedTime.offset(asUtc - 86400000, zone) + ms;
    }

    /**
     * Wall clock with milliseconds.
     * @param {number} ms
     * @param {string} [zone]
     * @returns {WallTime & {ms: number}}
     */
    public static wall(ms: number, zone: string = DateValue.UTC): WallTime & {ms: number;} {
        return {...ZonedTime.wall(ms, zone), ms: ((ms % 1000) + 1000) % 1000};
    }

    /**
     * Add units (months and years on the wall clock, the day kept or the last day of the month).
     * @param {number} ms
     * @param {number} amount may be negative
     * @param {DateUnit} unit
     * @param {string} [zone]
     * @returns {number}
     */
    public static add(ms: number, amount: number, unit: DateUnit, zone: string = DateValue.UTC): number {
        if (unit === DateUnit.months || unit === DateUnit.years) {
            const w = DateValue.wall(ms, zone);
            const months = (w.year * 12) + (w.month - 1) + Math.trunc(unit === DateUnit.years ? amount * 12 : amount);
            const year = Math.floor(months / 12);
            const month = (months % 12) + 1;

            return DateValue.fromWall(year, month, Math.min(w.day, ZonedTime.daysInMonth(year, month)), w.hour, w.minute, w.second, w.ms, zone) ?? ms;
        }

        if (unit === DateUnit.days || unit === DateUnit.weeks) {
            // on the wall clock: 1 day later is the same time, also over a daylight saving change
            const w = DateValue.wall(ms, zone);
            const date = new Date(Date.UTC(w.year, w.month - 1, w.day + Math.trunc(amount * (unit === DateUnit.weeks ? 7 : 1))));

            return DateValue.fromWall(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), w.hour, w.minute, w.second, w.ms, zone) ?? ms;
        }

        return ms + (amount * DateValue.UNIT_MS[unit]);
    }

    /**
     * Span from a to b in units (months and years: whole ones on the wall clock; others with fractions).
     * @param {number} a
     * @param {number} b
     * @param {DateUnit} unit
     * @param {string} [zone]
     * @returns {number}
     */
    public static between(a: number, b: number, unit: DateUnit, zone: string = DateValue.UTC): number {
        if (unit === DateUnit.months || unit === DateUnit.years) {
            const sign = b >= a ? 1 : -1;
            const [from, to] = sign === 1 ? [a, b] : [b, a];
            const wf = DateValue.wall(from, zone);
            const wt = DateValue.wall(to, zone);
            let months = ((wt.year - wf.year) * 12) + (wt.month - wf.month);

            if (months > 0 && DateValue.add(from, months, DateUnit.months, zone) > to) {
                months--;
            }

            return sign * (unit === DateUnit.years ? Math.trunc(months / 12) : months);
        }

        return (b - a) / DateValue.UNIT_MS[unit];
    }

    /**
     * Round to a step of units on the wall clock (days and larger: to midnight / the first of the month / year).
     * @param {number} ms
     * @param {DateUnit} unit
     * @param {number} step
     * @param {'down'|'up'|'nearest'} mode
     * @param {string} [zone]
     * @returns {number}
     */
    public static round(ms: number, unit: DateUnit, step: number, mode: 'down' | 'up' | 'nearest', zone: string = DateValue.UTC): number {
        const w = DateValue.wall(ms, zone);
        const n = Math.max(1, Math.trunc(step));
        let down: number;

        switch (unit) {
            case DateUnit.years:
                down = DateValue.fromWall(w.year - (w.year % n), 1, 1, 0, 0, 0, 0, zone) ?? ms;
                break;

            case DateUnit.months: {
                const month = w.month - 1 - ((w.month - 1) % n);

                down = DateValue.fromWall(w.year, month + 1, 1, 0, 0, 0, 0, zone) ?? ms;
                break;
            }

            case DateUnit.weeks:
                // weeks start on Monday
                down = DateValue.add(DateValue.fromWall(w.year, w.month, w.day, 0, 0, 0, 0, zone) ?? ms, -((w.weekday + 6) % 7), DateUnit.days, zone);
                break;

            case DateUnit.days:
                down = DateValue.fromWall(w.year, w.month, w.day, 0, 0, 0, 0, zone) ?? ms;
                break;

            default: {
                // within the day on the wall clock
                const dayStart = DateValue.fromWall(w.year, w.month, w.day, 0, 0, 0, 0, zone) ?? ms;
                const size = DateValue.UNIT_MS[unit] * n;

                down = dayStart + (Math.floor((ms - dayStart) / size) * size);
            }
        }

        if (mode === 'down' || down === ms) {
            return down;
        }

        const up = unit === DateUnit.years || unit === DateUnit.months || unit === DateUnit.weeks || unit === DateUnit.days ?
            DateValue.add(down, n, unit, zone) :
            down + (DateValue.UNIT_MS[unit] * n);

        if (mode === 'up') {
            return up;
        }

        return ms - down < up - ms ? down : up;
    }

    /**
     * Format with a pattern: yyyy yy MM M dd d HH H mm m ss s SSS, EEEE (weekday) EEE (short), 'text'; or iso / ms.
     * @param {number} ms
     * @param {string} pattern
     * @param {string} [zone]
     * @returns {string|number}
     */
    public static format(ms: number, pattern: string, zone: string = DateValue.UTC): string | number {
        if (pattern === 'ms') {
            return ms;
        }

        const w = DateValue.wall(ms, zone);

        if (pattern === 'iso') {
            if (zone === DateValue.UTC) {
                return new Date(ms).toISOString();
            }

            const offset = Math.round(ZonedTime.offset(ms, zone) / 60000);
            const sign = offset < 0 ? '-' : '+';
            const abs = Math.abs(offset);

            return `${DateValue.format(ms, 'yyyy-MM-dd\'T\'HH:mm:ss.SSS', zone)}${sign}${DateValue._pad(Math.floor(abs / 60), 2)}:${DateValue._pad(abs % 60, 2)}`;
        }

        return pattern.replace(DateValue.TOKENS, (token: string): string => {
            switch (token) {
                case 'yyyy':
                    return DateValue._pad(w.year, 4);

                case 'yy':
                    return DateValue._pad(w.year % 100, 2);

                case 'MM':
                    return DateValue._pad(w.month, 2);

                case 'M':
                    return String(w.month);

                case 'dd':
                    return DateValue._pad(w.day, 2);

                case 'd':
                    return String(w.day);

                case 'HH':
                    return DateValue._pad(w.hour, 2);

                case 'H':
                    return String(w.hour);

                case 'mm':
                    return DateValue._pad(w.minute, 2);

                case 'm':
                    return String(w.minute);

                case 'ss':
                    return DateValue._pad(w.second, 2);

                case 's':
                    return String(w.second);

                case 'SSS':
                    return DateValue._pad(w.ms, 3);

                case 'EEEE':
                    return DateValue.WEEKDAYS[w.weekday];

                case 'EEE':
                    return DateValue.WEEKDAYS[w.weekday].slice(0, 3);

                default:
                    return token.length === 2 ? '\'' : token.slice(1, -1);
            }
        });
    }

    /**
     * Number with leading zeros.
     * @param {number} value
     * @param {number} length
     * @returns {string}
     * @protected
     */
    protected static _pad(value: number, length: number): string {
        return String(value).padStart(length, '0');
    }

}