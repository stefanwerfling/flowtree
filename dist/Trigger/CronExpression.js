import { ZonedTime } from './ZonedTime.js';
export class CronExpression {
    expression;
    static SEARCH_DAYS = 366 * 5;
    static _FIELDS = [
        { name: 'second', min: 0, max: 59 },
        { name: 'minute', min: 0, max: 59 },
        { name: 'hour', min: 0, max: 23 },
        { name: 'day', min: 1, max: 31 },
        { name: 'month', min: 1, max: 12, names: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] },
        { name: 'weekday', min: 0, max: 7, names: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] }
    ];
    _second;
    _minute;
    _hour;
    _day;
    _month;
    _weekday;
    constructor(expression) {
        this.expression = expression;
        const parts = expression.trim().split(/\s+/u);
        if (parts.length === 5) {
            parts.unshift('0');
        }
        if (parts.length !== 6) {
            throw new Error(`cron "${expression}": 5 or 6 fields expected, got ${parts.length}`);
        }
        const fields = parts.map((part, index) => CronExpression._field(part, CronExpression._FIELDS[index]));
        this._second = fields[0];
        this._minute = fields[1];
        this._hour = fields[2];
        this._day = fields[3];
        this._month = fields[4];
        const weekday = fields[5];
        this._weekday = { any: weekday.any, values: [...new Set(weekday.values.map((v) => v % 7))].sort((a, b) => a - b) };
    }
    static check(expression) {
        try {
            new CronExpression(expression);
            return null;
        }
        catch (e) {
            return e instanceof Error ? e.message : String(e);
        }
    }
    matchesDay(year, month, day) {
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
    next(after, zone) {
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
    static _field(raw, spec) {
        const text = raw === '?' ? '*' : raw;
        const values = new Set();
        const value = (item) => {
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
            let from;
            let to;
            if (range === '*') {
                from = spec.min;
                to = spec.name === 'weekday' ? 6 : spec.max;
            }
            else if (range.includes('-')) {
                const [a, b] = range.split('-');
                from = value(a);
                to = value(b);
                if (from > to) {
                    throw new Error(`cron ${spec.name}: range ${range} goes backwards`);
                }
            }
            else {
                from = value(range);
                to = stepText === undefined ? from : spec.max;
            }
            for (let n = from; n <= to; n += step) {
                values.add(n);
            }
        }
        return { values: [...values].sort((a, b) => a - b), any: text === '*' };
    }
}
//# sourceMappingURL=CronExpression.js.map