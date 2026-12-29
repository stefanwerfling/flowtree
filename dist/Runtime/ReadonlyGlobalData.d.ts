import type { GlobalAccess } from './EntryHandler.js';
export declare class ReadonlyGlobalData implements GlobalAccess {
    protected _data: Readonly<Record<string, unknown>>;
    constructor(data: Readonly<Record<string, unknown>>);
    get(key: string): unknown;
    has(key: string): boolean;
    set(key: string): void;
    delete(key: string): void;
}
