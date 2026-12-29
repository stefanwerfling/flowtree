export interface EListStorage<T> {
    addElement(value: T): void;
    getElements(): T[];
    removeElement(value: T): boolean;
    removeAll(): void;
    contains(value: T): boolean;
    size(): number;
}
