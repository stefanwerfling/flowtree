import { DateUnit } from '../Schemas/index.js';
import { ZonedTime } from '../Trigger/ZonedTime.js';
export class DateValue {
    static UTC = 'UTC';
    static UNIT_MS = {
        [DateUnit.milliseconds]: 1,
        [DateUnit.seconds]: 1000,
        [DateUnit.minutes]: 60000,
        [DateUnit.hours]: 3600000,
        [DateUnit.days]: 86400000,
        [DateUnit.weeks]: 604800000
    };
    static TOKENS = /yyyy|yy|MM|M|dd|d|HH|H|mm|m|ss|s|SSS|EEEE|EEE|'[^']*'/gu;
    static WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    static parse(value, zone = DateValue.UTC) {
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
        return DateValue.fromWall(Number(iso[1]), Number(iso[2]), Number(iso[3]), Number(iso[4] ?? 0), Number(iso[5] ?? 0), Number(iso[6] ?? 0), Number((iso[7] ?? '0').padEnd(3, '0')), zone);
    }
    static fromWall(year, month, day, hour, minute, second, ms, zone = DateValue.UTC) {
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
    static wall(ms, zone = DateValue.UTC) {
        return { ...ZonedTime.wall(ms, zone), ms: ((ms % 1000) + 1000) % 1000 };
    }
    static add(ms, amount, unit, zone = DateValue.UTC) {
        if (unit === DateUnit.months || unit === DateUnit.years) {
            const w = DateValue.wall(ms, zone);
            const months = (w.year * 12) + (w.month - 1) + Math.trunc(unit === DateUnit.years ? amount * 12 : amount);
            const year = Math.floor(months / 12);
            const month = (months % 12) + 1;
            return DateValue.fromWall(year, month, Math.min(w.day, ZonedTime.daysInMonth(year, month)), w.hour, w.minute, w.second, w.ms, zone) ?? ms;
        }
        if (unit === DateUnit.days || unit === DateUnit.weeks) {
            const w = DateValue.wall(ms, zone);
            const date = new Date(Date.UTC(w.year, w.month - 1, w.day + Math.trunc(amount * (unit === DateUnit.weeks ? 7 : 1))));
            return DateValue.fromWall(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), w.hour, w.minute, w.second, w.ms, zone) ?? ms;
        }
        return ms + (amount * DateValue.UNIT_MS[unit]);
    }
    static between(a, b, unit, zone = DateValue.UTC) {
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
    static round(ms, unit, step, mode, zone = DateValue.UTC) {
        const w = DateValue.wall(ms, zone);
        const n = Math.max(1, Math.trunc(step));
        let down;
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
                down = DateValue.add(DateValue.fromWall(w.year, w.month, w.day, 0, 0, 0, 0, zone) ?? ms, -((w.weekday + 6) % 7), DateUnit.days, zone);
                break;
            case DateUnit.days:
                down = DateValue.fromWall(w.year, w.month, w.day, 0, 0, 0, 0, zone) ?? ms;
                break;
            default: {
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
    static format(ms, pattern, zone = DateValue.UTC) {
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
        return pattern.replace(DateValue.TOKENS, (token) => {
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
    static _pad(value, length) {
        return String(value).padStart(length, '0');
    }
}
//# sourceMappingURL=DateValue.js.map