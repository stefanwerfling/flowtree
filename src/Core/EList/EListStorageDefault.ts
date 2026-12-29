// New: replaces logictree's EListStorageDefault (flowtree has no logictree dependency)
import type {EListStorage} from './EListStorage.js';

/**
 * EListStorageDefault - in-memory storage (insertion ordered Set, identity equality).
 * @template T element type
 */
export class EListStorageDefault<T> implements EListStorage<T> {

    /**
     * Elements.
     */
    protected _container: Set<T> = new Set();

    public addElement(value: T): void {
        this._container.add(value);
    }

    public getElements(): T[] {
        return Array.from(this._container);
    }

    public removeElement(value: T): boolean {
        return this._container.delete(value);
    }

    public removeAll(): void {
        this._container.clear();
    }

    public contains(value: T): boolean {
        return this._container.has(value);
    }

    public size(): number {
        return this._container.size;
    }

}