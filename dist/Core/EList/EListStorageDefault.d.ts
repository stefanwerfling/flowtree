import type { EListStorage } from './EListStorage.js';
export declare class EListStorageDefault<T> implements EListStorage<T> {
    protected _container: Set<T>;
    addElement(value: T): void;
    getElements(): T[];
    removeElement(value: T): boolean;
    removeAll(): void;
    contains(value: T): boolean;
    size(): number;
}
