// New: read-only global data of remote steps
import type {GlobalAccess} from './EntryHandler.js';

/**
 * ReadonlyGlobalData - snapshot of the process global data sent with a remote step; writes throw.
 */
export class ReadonlyGlobalData implements GlobalAccess {

    protected _data: Readonly<Record<string, unknown>>;

    public constructor(data: Readonly<Record<string, unknown>>) {
        this._data = data;
    }

    public get(key: string): unknown {
        return Object.hasOwn(this._data, key) ? this._data[key] : undefined;
    }

    public has(key: string): boolean {
        return Object.hasOwn(this._data, key);
    }

    public set(key: string): void {
        throw new Error(`global data is read-only in remote steps (set "${key}")`);
    }

    public delete(key: string): void {
        throw new Error(`global data is read-only in remote steps (delete "${key}")`);
    }

}