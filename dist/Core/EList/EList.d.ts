import type { EListStorage } from './EListStorage.js';
export declare abstract class EList<T> {
    protected _storage: EListStorage<T>;
    constructor(storage?: EListStorage<T> | null);
    protected _createDefaultStorage(): EListStorage<T>;
    count(): number;
}
