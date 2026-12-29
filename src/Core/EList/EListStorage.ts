// New: replaces logictree's EListStorage (flowtree has no logictree dependency)

/**
 * EListStorage - element storage behind an EList (in-memory by default, exchangeable).
 * @template T element type
 */
export interface EListStorage<T> {

    /**
     * Add an element at the end.
     * @param {T} value
     */
    addElement(value: T): void;

    /**
     * All elements in insertion order (a copy, safe to modify the list while iterating).
     * @returns {T[]}
     */
    getElements(): T[];

    /**
     * Remove an element (identity).
     * @param {T} value
     * @returns {boolean} true if it was in the storage
     */
    removeElement(value: T): boolean;

    /**
     * Remove all elements.
     */
    removeAll(): void;

    /**
     * Contains the element (identity)?
     * @param {T} value
     * @returns {boolean}
     */
    contains(value: T): boolean;

    /**
     * Count of elements.
     * @returns {number}
     */
    size(): number;
}