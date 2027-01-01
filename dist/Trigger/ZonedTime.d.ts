export type WallTime = {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    weekday: number;
};
export declare class ZonedTime {
    protected static _formats: Map<string, Intl.DateTimeFormat>;
    protected static readonly _WEEKDAYS: readonly string[];
    static isZone(zone: string | undefined): boolean;
    static wall(ms: number, zone?: string): WallTime;
    static offset(ms: number, zone?: string): number;
    static toUtc(year: number, month: number, day: number, hour: number, minute: number, second: number, zone?: string): number | null;
    static daysInMonth(year: number, month: number): number;
    protected static _format(zone: string | undefined): Intl.DateTimeFormat;
}
