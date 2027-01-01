import { type ScheduleConfig, type ScheduleRule, ScheduleUnit } from '../Schemas/index.js';
type Range = {
    min: number;
    max: number;
};
export declare class ScheduleRules {
    protected static readonly _INTERVALS: Partial<Record<ScheduleUnit, Range>>;
    static toCron(rule: ScheduleRule): string;
    static check(config: ScheduleConfig): string[];
    static next(config: ScheduleConfig, after: number): number | null;
    static upcoming(config: ScheduleConfig, after: number, count: number): number[];
}
export {};
