export class ReadonlyGlobalData {
    _data;
    constructor(data) {
        this._data = data;
    }
    get(key) {
        return Object.hasOwn(this._data, key) ? this._data[key] : undefined;
    }
    has(key) {
        return Object.hasOwn(this._data, key);
    }
    set(key) {
        throw new Error(`global data is read-only in remote steps (set "${key}")`);
    }
    delete(key) {
        throw new Error(`global data is read-only in remote steps (delete "${key}")`);
    }
}
//# sourceMappingURL=ReadonlyGlobalData.js.map