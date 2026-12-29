// New: replaces logictree's EList (flowtree has no logictree dependency)
import type {EListStorage} from './EListStorage.js';
import {EListStorageDefault} from './EListStorageDefault.js';

/**
 * EList - base list; elements live in an exchangeable EListStorage (default: in-memory).
 * Subclasses add typed accessors (addX/getX) on top of `this._storage`.
 * @template T element type
 */
export abstract class EList<T> {

    /**
     * List storage.
     */
    protected _storage: EListStorage<T>;

    /**
     * Constructor.
     * @param {EListStorage<T>|null} storage default EListStorageDefault
     */
    public constructor(storage: EListStorage<T> | null = null) {
        this._storage = storage ?? this._createDefaultStorage();
    }

    /**
     * Create the default storage (override for another backend).
     * @returns {EListStorage<T>}
     */
    protected _createDefaultStorage(): EListStorage<T> {
        return new EListStorageDefault<T>();
    }

    /**
     * Count of elements.
     * @returns {number}
     */
    public count(): number {
        return this._storage.size();
    }

}