export declare class Secret {
    #private;
    static readonly REDACTED = "[redacted]";
    constructor(value: unknown);
    reveal<T = unknown>(): T;
    toJSON(): string;
    toString(): string;
}
