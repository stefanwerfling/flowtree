export type Holiday = {
    date: string;
    name: string;
};
type Rule = {
    name: string;
    month?: number;
    day?: number;
    easter?: number;
    states?: readonly string[];
    from?: number;
    bussUndBettag?: boolean;
};
export declare class Holidays {
    static readonly STATES: readonly string[];
    static readonly RULES: readonly Rule[];
    static easter(year: number): {
        month: number;
        day: number;
    };
    static of(year: number, state?: string): Holiday[];
    static nameOf(year: number, month: number, day: number, state?: string): string | null;
}
export {};
