type CronField = {
    values: readonly number[];
    any: boolean;
};
type FieldSpec = {
    name: string;
    min: number;
    max: number;
    names?: readonly string[];
};
export declare class CronExpression {
    readonly expression: string;
    static readonly SEARCH_DAYS: number;
    protected static readonly _FIELDS: readonly FieldSpec[];
    protected readonly _second: CronField;
    protected readonly _minute: CronField;
    protected readonly _hour: CronField;
    protected readonly _day: CronField;
    protected readonly _month: CronField;
    protected readonly _weekday: CronField;
    constructor(expression: string);
    static check(expression: string): string | null;
    matchesDay(year: number, month: number, day: number): boolean;
    next(after: number, zone?: string): number | null;
    protected static _field(raw: string, spec: FieldSpec): CronField;
}
export {};
