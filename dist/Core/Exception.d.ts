export declare class Exception extends Error {
    static readonly ARGUMENT = "ARGUMENT";
    static readonly LOGIC = "LOGIC";
    static readonly GENERAL = "GENERAL";
    static readonly CRITICAL = "CRITICAL";
    static readonly WARNING = "WARNING";
    static readonly ERROR = "ERROR";
    static readonly DEBUG = "DEBUG";
    static readonly INFORMATION = "INFORMATION";
    code: number;
    protected _reporter: string | null;
    protected _type: string;
    protected _level: string;
    protected _variables: unknown[];
    static i<T extends Exception>(this: new (message: string, code: number) => T, message?: string, code?: number): T;
    constructor(message?: string, code?: number, options?: ErrorOptions);
    getCode(): number;
    getMessage(): string;
    setMessage(message: string): this;
    addVariable(variable: unknown): this;
    setType(type: string): this;
    getType(): string;
    setLevel(level: string): this;
    getLevel(): string;
    getReporter(): string | null;
    trigger(): never;
    toString(): string;
}
