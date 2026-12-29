export class GlobalData {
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
    set(key, value) {
        this._data[key] = value;
    }
    delete(key) {
        delete this._data[key];
    }
}
//# sourceMappingURL=GlobalData.js.map