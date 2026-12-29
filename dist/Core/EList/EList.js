import { EListStorageDefault } from './EListStorageDefault.js';
export class EList {
    _storage;
    constructor(storage = null) {
        this._storage = storage ?? this._createDefaultStorage();
    }
    _createDefaultStorage() {
        return new EListStorageDefault();
    }
    count() {
        return this._storage.size();
    }
}
//# sourceMappingURL=EList.js.map