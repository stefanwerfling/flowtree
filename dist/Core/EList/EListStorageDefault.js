export class EListStorageDefault {
    _container = new Set();
    addElement(value) {
        this._container.add(value);
    }
    getElements() {
        return Array.from(this._container);
    }
    removeElement(value) {
        return this._container.delete(value);
    }
    removeAll() {
        this._container.clear();
    }
    contains(value) {
        return this._container.has(value);
    }
    size() {
        return this._container.size;
    }
}
//# sourceMappingURL=EListStorageDefault.js.map