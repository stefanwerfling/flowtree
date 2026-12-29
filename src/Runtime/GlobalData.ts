// New: process global data access of the token runtime
import type {GlobalAccess} from './EntryHandler.js';

/**
 * GlobalData - access to ProcessState.global (R3: last write wins).
 */
export class GlobalData implements GlobalAccess {

    protected _data: Record<string, unknown>;

    /**
     * Constructor.
     * @param {Record<string, unknown>} data ProcessState.global (written in place)
     */
    public constructor(data: Record<string, unknown>) {
        this._data = data;
    }

    public get(key: string): unknown {
        return Object.hasOwn(this._data, key) ? this._data[key] : undefined;
    }

    public has(key: string): boolean {
        return Object.hasOwn(this._data, key);
    }

    public set(key: string, value: unknown): void {
        this._data[key] = value;
    }

    public delete(key: string): void {
        delete this._data[key];
    }

}