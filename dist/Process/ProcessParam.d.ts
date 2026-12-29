export declare class ProcessParam {
    protected _id: string | null;
    protected _name: string;
    protected _value: unknown;
    constructor(id?: string | null);
    getId(): string | null;
    setName(name: string): void;
    getName(): string;
    setValue(value: unknown): void;
    getValue(): unknown;
    compare(param: ProcessParam): boolean;
}
