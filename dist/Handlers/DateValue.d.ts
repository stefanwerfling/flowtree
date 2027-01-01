import { DateUnit } from '../Schemas/index.js';
import { type WallTime } from '../Trigger/ZonedTime.js';
export declare class DateValue {
    static readonly UTC = "UTC";
    static readonly UNIT_MS: Readonly<Record<string, number>>;
    static readonly TOKENS: RegExp;
    static readonly WEEKDAYS: readonly string[];
    static parse(value: unknown, zone?: string): number | null;
    static fromWall(year: number, month: number, day: number, hour: number, minute: number, second: number, ms: number, zone?: string): number | null;
    static wall(ms: number, zone?: string): WallTime & {
        ms: number;
    };
    static add(ms: number, amount: number, unit: DateUnit, zone?: string): number;
    static between(a: number, b: number, unit: DateUnit, zone?: string): number;
    static round(ms: number, unit: DateUnit, step: number, mode: 'down' | 'up' | 'nearest', zone?: string): number;
    static format(ms: number, pattern: string, zone?: string): string | number;
    protected static _pad(value: number, length: number): string;
}
