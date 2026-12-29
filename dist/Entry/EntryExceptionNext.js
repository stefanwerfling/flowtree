import { EntryException } from './EntryException.js';
export class EntryExceptionNext extends EntryException {
    _nextEntry;
    _params;
    static create(entry, params) {
        return new EntryExceptionNext(entry, params);
    }
    constructor(entry, params) {
        super(`next entry: ${entry.getId()}`, 0);
        this._nextEntry = entry;
        this._params = params;
    }
    getNextEntry() {
        return this._nextEntry;
    }
    getParams() {
        return this._params;
    }
    trigger() {
        throw this;
    }
}
//# sourceMappingURL=EntryExceptionNext.js.map