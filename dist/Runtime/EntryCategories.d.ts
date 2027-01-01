export type EntryCategory = {
    key: string;
    label: string;
};
export declare class EntryCategories {
    static readonly TRIGGER = "trigger";
    static readonly FLOW = "flow";
    static readonly DATA = "data";
    static readonly LIST = "list";
    static readonly TEXT = "text";
    static readonly DATE = "date";
    static readonly MATH = "math";
    static readonly HUMAN = "human";
    static readonly MESSAGE = "message";
    static readonly INTEGRATION = "integration";
    static readonly CODE = "code";
    static readonly ALL: readonly EntryCategory[];
    static compare(a: string, b: string): number;
}
