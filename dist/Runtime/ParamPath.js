export class ParamPath {
    static _FORBIDDEN = new Set(['__proto__', 'prototype', 'constructor']);
    static _cache = new Map();
    static parse(path) {
        const cached = ParamPath._cache.get(path);
        if (cached !== undefined) {
            return cached;
        }
        const keys = path.replace(/\[(\d+)\]/gu, '.$1').split('.').filter((k) => k !== '');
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
    static get(data, path) {
        let current = data;
        for (const key of ParamPath.parse(path)) {
            if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
                return undefined;
            }
            current = current[key];
        }
        return current;
    }
    static has(data, path) {
        let current = data;
        for (const key of ParamPath.parse(path)) {
            if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
                return false;
            }
            current = current[key];
        }
        return true;
    }
    static set(data, path, value) {
        const keys = ParamPath.parse(path);
        if (keys.length === 0) {
            throw new Error('ParamPath: empty path');
        }
        return ParamPath._setIn(data, keys, 0, value, false);
    }
    static remove(data, path) {
        const keys = ParamPath.parse(path);
        if (keys.length === 0 || !ParamPath.has(data, path)) {
            return { ...data };
        }
        return ParamPath._setIn(data, keys, 0, undefined, true);
    }
    static _setIn(node, keys, i, value, remove) {
        const key = keys[i];
        let copy;
        if (Array.isArray(node)) {
            copy = [...node];
        }
        else if (typeof node === 'object' && node !== null) {
            copy = { ...node };
        }
        else {
            copy = {};
        }
        const target = copy;
        if (i === keys.length - 1) {
            if (remove) {
                if (Array.isArray(copy) && (/^\d+$/u).test(key)) {
                    copy.splice(Number(key), 1);
                }
                else {
                    delete target[key];
                }
            }
            else {
                target[key] = value;
            }
            return copy;
        }
        const child = Object.hasOwn(target, key) ? target[key] : undefined;
        target[key] = ParamPath._setIn(child, keys, i + 1, value, remove);
        return copy;
    }
}
//# sourceMappingURL=ParamPath.js.map