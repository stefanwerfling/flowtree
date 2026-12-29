// New: small sandboxed path syntax for params (A5), no code evaluation

/**
 * ParamPath - read and write params by path: `a.b`, `items[0].price`, `items.0.price`.
 * Writes never mutate: the objects/arrays along the path are copied. Keys __proto__, prototype and constructor
 * are rejected.
 */
export class ParamPath {

    protected static readonly _FORBIDDEN = new Set<string>(['__proto__', 'prototype', 'constructor']);

    protected static readonly _cache = new Map<string, readonly string[]>();

    /**
     * Split a path into keys.
     * @param {string} path
     * @returns {string[]}
     */
    public static parse(path: string): readonly string[] {
        const cached = ParamPath._cache.get(path);

        if (cached !== undefined) {
            return cached;
        }

        const keys = path.replace(/\[(\d+)\]/gu, '.$1').split('.').filter((k: string): boolean => k !== '');

        for (const key of keys) {
            if (ParamPath._FORBIDDEN.has(key)) {
                throw new Error(`ParamPath: forbidden key "${key}" in "${path}"`);
            }
        }

        if (ParamPath._cache.size > 1000) {
            ParamPath._cache.clear();
        }

        ParamPath._cache.set(path, keys);

        return keys;
    }

    /**
     * Value at path (undefined if missing).
     * @param {unknown} data
     * @param {string} path
     * @returns {unknown}
     */
    public static get(data: unknown, path: string): unknown {
        let current: unknown = data;

        for (const key of ParamPath.parse(path)) {
            if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
                return undefined;
            }

            current = (current as Record<string, unknown>)[key];
        }

        return current;
    }

    /**
     * Path exists.
     * @param {unknown} data
     * @param {string} path
     * @returns {boolean}
     */
    public static has(data: unknown, path: string): boolean {
        let current: unknown = data;

        for (const key of ParamPath.parse(path)) {
            if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
                return false;
            }

            current = (current as Record<string, unknown>)[key];
        }

        return true;
    }

    /**
     * Copy of data with value at path (missing objects are created).
     * @param {Record<string, unknown>} data
     * @param {string} path
     * @param {unknown} value
     * @returns {Record<string, unknown>}
     */
    public static set(data: Readonly<Record<string, unknown>>, path: string, value: unknown): Record<string, unknown> {
        const keys = ParamPath.parse(path);

        if (keys.length === 0) {
            throw new Error('ParamPath: empty path');
        }

        return ParamPath._setIn(data, keys, 0, value, false) as Record<string, unknown>;
    }

    /**
     * Copy of data without path.
     * @param {Record<string, unknown>} data
     * @param {string} path
     * @returns {Record<string, unknown>}
     */
    public static remove(data: Readonly<Record<string, unknown>>, path: string): Record<string, unknown> {
        const keys = ParamPath.parse(path);

        if (keys.length === 0 || !ParamPath.has(data, path)) {
            return {...data};
        }

        return ParamPath._setIn(data, keys, 0, undefined, true) as Record<string, unknown>;
    }

    /**
     * Copy-on-write along the keys.
     * @param {unknown} node
     * @param {string[]} keys
     * @param {number} i
     * @param {unknown} value
     * @param {boolean} remove
     * @returns {unknown}
     */
    protected static _setIn(node: unknown, keys: readonly string[], i: number, value: unknown, remove: boolean): unknown {
        const key = keys[i];
        let copy: Record<string, unknown> | unknown[];

        if (Array.isArray(node)) {
            copy = [...node];
        } else if (typeof node === 'object' && node !== null) {
            copy = {...node as Record<string, unknown>};
        } else {
            copy = {};
        }

        const target = copy as Record<string, unknown>;

        if (i === keys.length - 1) {
            if (remove) {
                if (Array.isArray(copy) && (/^\d+$/u).test(key)) {
                    copy.splice(Number(key), 1);
                } else {
                    delete target[key];
                }
            } else {
                target[key] = value;
            }

            return copy;
        }

        const child = Object.hasOwn(target, key) ? target[key] : undefined;

        target[key] = ParamPath._setIn(child, keys, i + 1, value, remove);

        return copy;
    }

}