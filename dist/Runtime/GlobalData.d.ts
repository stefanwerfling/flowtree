import type { GlobalAccess } from './EntryHandler.js';
export declare class GlobalData implements GlobalAccess {
    protected _data: Record<string, unknown>;
    constructor(data: Record<string, unknown>);
    get(key: string): unknown;
    has(key: string): boolean;
    set(key: string, value: unknown): void;
    delete(key: string): void;
}
