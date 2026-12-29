import { EList } from '../Core/index.js';
import { EntryTypeRegistry } from './EntryTypeRegistry.js';
export class EntryList extends EList {
    _index = new Map();
    addEntry(entry) {
        this._storage.addElement(entry);
        if (!this._index.has(entry.getId())) {
            this._index.set(entry.getId(), entry);
        }
    }
    removeEntry(entry) {
        const removed = this._storage.removeElement(entry);
        if (removed && this._index.get(entry.getId()) === entry) {
            this._index.delete(entry.getId());
        }
        return removed;
    }
    getEntry(id) {
        const indexed = this._index.get(id);
        if (indexed !== undefined) {
            return indexed;
        }
        const entry = this._storage.getElements().find((tentry) => tentry.getId() === id) ?? null;
        if (entry !== null) {
            this._index.set(id, entry);
        }
        return entry;
    }
    getEntrys() {
        return this._storage.getElements();
    }
    getEntrysByClass(classname) {
        return this._storage.getElements().filter((entry) => entry.getSourceClass() === classname);
    }
    createEntry(entryclass, addList = true) {
        const entry = EntryTypeRegistry.create(entryclass);
        if (entry !== null && addList) {
            this.addEntry(entry);
        }
        return entry;
    }
    getEntrysByGroupEntryId(id) {
        return this._storage.getElements().filter((entry) => entry.getGroupEntryId() === id);
    }
}
//# sourceMappingURL=EntryList.js.map