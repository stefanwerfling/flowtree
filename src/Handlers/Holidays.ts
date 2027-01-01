// New: German public holidays of the DateTime entry (info), like the holiday info of the date entry of format 1

/**
 * A holiday.
 */
export type Holiday = {

    /**
     * Date, yyyy-MM-dd.
     */
    date: string;
    name: string;
};

/**
 * Rule of a holiday: fixed day or days after Easter Sunday, the states (empty: nationwide) and the first year.
 */
type Rule = {name: string; month?: number; day?: number; easter?: number; states?: readonly string[]; from?: number; bussUndBettag?: boolean;};

/**
 * Holidays - German public holidays by year, nationwide or for a state (BW, BY, BE, BB, HB, HH, HE, MV, NI, NW, RP,
 * SL, SN, ST, SH, TH). Regional ones of parts of a state (e.g. Augsburg, Mariä Himmelfahrt in parts of Bavaria) are
 * not included.
 */
export class Holidays {

    /**
     * State codes.
     */
    public static readonly STATES: readonly string[] = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'];

    /**
     * Rules.
     */
    public static readonly RULES: readonly Rule[] = [
        {name: 'Neujahr', month: 1, day: 1},
        {name: 'Heilige Drei Könige', month: 1, day: 6, states: ['BW', 'BY', 'ST']},
        {name: 'Internationaler Frauentag', month: 3, day: 8, states: ['BE'], from: 2019},
        {name: 'Internationaler Frauentag', month: 3, day: 8, states: ['MV'], from: 2023},
        {name: 'Karfreitag', easter: -2},
        {name: 'Ostersonntag', easter: 0, states: ['BB']},
        {name: 'Ostermontag', easter: 1},
        {name: 'Tag der Arbeit', month: 5, day: 1},
        {name: 'Christi Himmelfahrt', easter: 39},
        {name: 'Pfingstsonntag', easter: 49, states: ['BB']},
        {name: 'Pfingstmontag', easter: 50},
        {name: 'Fronleichnam', easter: 60, states: ['BW', 'BY', 'HE', 'NW', 'RP', 'SL']},
        {name: 'Mariä Himmelfahrt', month: 8, day: 15, states: ['SL']},
        {name: 'Weltkindertag', month: 9, day: 20, states: ['TH'], from: 2019},
        {name: 'Tag der Deutschen Einheit', month: 10, day: 3},
        {name: 'Reformationstag', month: 10, day: 31, states: ['BB', 'MV', 'SN', 'ST', 'TH']},
        {name: 'Reformationstag', month: 10, day: 31, states: ['HB', 'HH', 'NI', 'SH'], from: 2018},
        {name: 'Allerheiligen', month: 11, day: 1, states: ['BW', 'BY', 'NW', 'RP', 'SL']},
        {name: 'Buß- und Bettag', bussUndBettag: true, states: ['SN']},
        {name: '1. Weihnachtstag', month: 12, day: 25},
        {name: '2. Weihnachtstag', month: 12, day: 26}
    ];

    /**
     * Easter Sunday (Gregorian, anonymous algorithm).
     * @param {number} year
     * @returns {{month: number; day: number}}
     */
    public static easter(year: number): {month: number; day: number;} {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = ((19 * a) + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + (2 * e) + (2 * i) - h - k) % 7;
        const m = Math.floor((a + (11 * h) + (22 * l)) / 451);
        const month = Math.floor((h + l - (7 * m) + 114) / 31);
        const day = ((h + l - (7 * m) + 114) % 31) + 1;

        return {month: month, day: day};
    }

    /**
     * Holidays of a year, sorted.
     * @param {number} year
     * @param {string} [state] state code, empty: nationwide only
     * @returns {Holiday[]}
     */
    public static of(year: number, state?: string): Holiday[] {
        const region = (state ?? '').toUpperCase();
        const easter = Holidays.easter(year);
        const easterMs = Date.UTC(year, easter.month - 1, easter.day);
        const list: Holiday[] = [];

        for (const rule of Holidays.RULES) {
            if (rule.from !== undefined && year < rule.from) {
                continue;
            }

            if (rule.states !== undefined && !rule.states.includes(region)) {
                continue;
            }

            let ms: number;

            if (rule.easter !== undefined) {
                ms = easterMs + (rule.easter * 86400000);
            } else if (rule.bussUndBettag === true) {
                // the Wednesday before November 23
                const nov22 = Date.UTC(year, 10, 22);
                const weekday = new Date(nov22).getUTCDay();

                ms = nov22 - (((weekday - 3 + 7) % 7) * 86400000);
            } else {
                ms = Date.UTC(year, (rule.month ?? 1) - 1, rule.day ?? 1);
            }

            list.push({date: new Date(ms).toISOString().slice(0, 10), name: rule.name});
        }

        return list.sort((a: Holiday, b: Holiday): number => a.date.localeCompare(b.date));
    }

    /**
     * Holiday of a day (null: none).
     * @param {number} year
     * @param {number} month 1 - 12
     * @param {number} day
     * @param {string} [state]
     * @returns {string|null}
     */
    public static nameOf(year: number, month: number, day: number, state?: string): string | null {
        const date = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        return Holidays.of(year, state).find((h: Holiday): boolean => h.date === date)?.name ?? null;
    }

}