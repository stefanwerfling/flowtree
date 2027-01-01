// New: wall clock time in an IANA time zone (schedules), built on Intl only

/**
 * Wall clock parts in a time zone.
 */
export type WallTime = {
    year: number;

    /**
     * 1 - 12.
     */
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;

    /**
     * 0 = Sunday.
     */
    weekday: number;
};

/**
 * ZonedTime - converts between Unix ms and the wall clock of a time zone. Times in a daylight saving gap do not exist
 * (toUtc gives null), times repeated when the clock goes back give the first one.
 */
export class ZonedTime {

    /**
     * Formatters per zone.
     * @protected
     */
    protected static _formats: Map<string, Intl.DateTimeFormat> = new Map();

    /**
     * Weekday names of the formatter.
     * @protected
     */
    protected static readonly _WEEKDAYS: readonly string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    /**
     * Is the zone known (undefined: the zone of the runtime)?
     * @param {string|undefined} zone
     * @returns {boolean}
     */
    public static isZone(zone: string | undefined): boolean {
        try {
            ZonedTime._format(zone);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Wall clock of a time.
     * @param {number} ms
     * @param {string} [zone] IANA zone, default: the zone of the runtime
     * @returns {WallTime}
     */
    public static wall(ms: number, zone?: string): WallTime {
        const parts: Record<string, string> = {};

        for (const part of ZonedTime._format(zone).formatToParts(new Date(ms))) {
            parts[part.type] = part.value;
        }

        return {
            year: Number(parts.year),
            month: Number(parts.month),
            day: Number(parts.day),
            // some runtimes give "24" at midnight
            hour: Number(parts.hour) % 24,
            minute: Number(parts.minute),
            second: Number(parts.second),
            weekday: ZonedTime._WEEKDAYS.indexOf(parts.weekday ?? '')
        };
    }

    /**
     * Offset of the zone at a time (ms to add to UTC for the wall clock).
     * @param {number} ms
     * @param {string} [zone]
     * @returns {number}
     */
    public static offset(ms: number, zone?: string): number {
        const w = ZonedTime.wall(ms, zone);
        const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);

        return asUtc - (Math.floor(ms / 1000) * 1000);
    }

    /**
     * Unix ms of a wall clock time (null: the time does not exist in the zone, daylight saving gap).
     * @param {number} year
     * @param {number} month 1 - 12
     * @param {number} day
     * @param {number} hour
     * @param {number} minute
     * @param {number} second
     * @param {string} [zone]
     * @returns {number|null}
     */
    public static toUtc(year: number, month: number, day: number, hour: number, minute: number, second: number, zone?: string): number | null {
        const asUtc = Date.UTC(year, month - 1, day, hour, minute, second);

        // the offset before and after the wanted time: the earlier one first (repeated hour: the first)
        const candidates = [asUtc - ZonedTime.offset(asUtc - 86400000, zone), asUtc - ZonedTime.offset(asUtc + 86400000, zone)]
        .sort((a: number, b: number): number => a - b);

        for (const candidate of candidates) {
            const w = ZonedTime.wall(candidate, zone);

            if (w.year === year && w.month === month && w.day === day && w.hour === hour && w.minute === minute && w.second === second) {
                return candidate;
            }
        }

        return null;
    }

    /**
     * Days of a month.
     * @param {number} year
     * @param {number} month 1 - 12
     * @returns {number}
     */
    public static daysInMonth(year: number, month: number): number {
        return new Date(Date.UTC(year, month, 0)).getUTCDate();
    }

    /**
     * Formatter of a zone.
     * @param {string|undefined} zone
     * @returns {Intl.DateTimeFormat}
     * @protected
     */
    protected static _format(zone: string | undefined): Intl.DateTimeFormat {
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