export class ZonedTime {
    static _formats = new Map();
    static _WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    static isZone(zone) {
        try {
            ZonedTime._format(zone);
            return true;
        }
        catch {
            return false;
        }
    }
    static wall(ms, zone) {
        const parts = {};
        for (const part of ZonedTime._format(zone).formatToParts(new Date(ms))) {
            parts[part.type] = part.value;
        }
        return {
            year: Number(parts.year),
            month: Number(parts.month),
            day: Number(parts.day),
            hour: Number(parts.hour) % 24,
            minute: Number(parts.minute),
            second: Number(parts.second),
            weekday: ZonedTime._WEEKDAYS.indexOf(parts.weekday ?? '')
        };
    }
    static offset(ms, zone) {
        const w = ZonedTime.wall(ms, zone);
        const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
        return asUtc - (Math.floor(ms / 1000) * 1000);
    }
    static toUtc(year, month, day, hour, minute, second, zone) {
        const asUtc = Date.UTC(year, month - 1, day, hour, minute, second);
        const candidates = [asUtc - ZonedTime.offset(asUtc - 86400000, zone), asUtc - ZonedTime.offset(asUtc + 86400000, zone)]
            .sort((a, b) => a - b);
        for (const candidate of candidates) {
            const w = ZonedTime.wall(candidate, zone);
            if (w.year === year && w.month === month && w.day === day && w.hour === hour && w.minute === minute && w.second === second) {
                return candidate;
            }
        }
        return null;
    }
    static daysInMonth(year, month) {
        return new Date(Date.UTC(year, month, 0)).getUTCDate();
    }
    static _format(zone) {
        const key = zone ?? '';
        let format = ZonedTime._formats.get(key);
        if (format === undefined) {
            format = new Intl.DateTimeFormat('en-US', {
                timeZone: zone,
                hourCycle: 'h23',
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
                weekday: 'short'
            });
            ZonedTime._formats.set(key, format);
        }
        return format;
    }
}
//# sourceMappingURL=ZonedTime.js.map