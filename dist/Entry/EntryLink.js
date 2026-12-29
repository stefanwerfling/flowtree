import { Utils } from '../Core/index.js';
import { WorkflowManager } from '../WorkflowManager.js';
import { WorkflowImportIds } from '../WorkflowImportIds.js';
export class EntryLink {
    _id;
    _name = '';
    _entry_id = '';
    constructor(id = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
    }
    getId() {
        return this._id;
    }
    setName(name) {
        this._name = name;
    }
    getName() {
        return this._name;
    }
    setEntryId(entryId) {
        this._entry_id = entryId;
    }
    getEntryId() {
        return this._entry_id;
    }
    getEntry() {
        if (this._entry_id !== '') {
            return WorkflowManager.getInstance().getEntryList().getEntry(this._entry_id);
        }
        return null;
    }
    toJson() {
        return {
            id: this._id,
            name: this._name,
            entryid: this._entry_id
        };
    }
    fromJson(data) {
        if (typeof data.id === 'string') {
            WorkflowImportIds.changeNewId(data.id, this._id);
        }
        if (typeof data.name === 'string') {
            this._name = data.name;
        }
        if (typeof data.entryid === 'string') {
            this._entry_id = data.entryid;
        }
    }
}
//# sourceMappingURL=EntryLink.js.map