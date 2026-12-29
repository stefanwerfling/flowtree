import { WorkflowManager } from '../WorkflowManager.js';
import { WorkflowImportIds } from '../WorkflowImportIds.js';
import { Entry } from './Entry.js';
import { EntryException } from './EntryException.js';
export class EntryGroup {
    _id = null;
    _entrys = [];
    constructor(groupid = null) {
        if (groupid !== null) {
            this._id = groupid;
            const entryList = WorkflowManager.getInstance().getEntryList();
            const startEntry = entryList.getEntry(groupid);
            if (startEntry !== null) {
                this._entrys.push(startEntry);
                for (const aentry of entryList.getEntrysByGroupEntryId(groupid)) {
                    if (aentry.getId() !== startEntry.getId()) {
                        this._entrys.push(aentry);
                    }
                }
            }
        }
    }
    getId() {
        return this._id;
    }
    getCount() {
        return this._entrys.length;
    }
    getEntrys() {
        return this._entrys;
    }
    toJson() {
        return {
            id: this._id,
            count: this.getCount(),
            entrys: this._entrys.map((entry) => entry.toJson())
        };
    }
    _createEntry(sclass) {
        const nentry = WorkflowManager.getInstance().getEntryList().createEntry(sclass, false);
        if (nentry === null) {
            return EntryException.i(EntryException.UNKNOWN_CLASS).addVariable(sclass).trigger();
        }
        return nentry;
    }
    _addImported(nentry) {
        WorkflowManager.getInstance().getEntryList().addEntry(nentry);
        if (nentry.getType() === Entry.TYPE_START) {
            this._id = nentry.getId();
        }
        this._entrys.push(nentry);
    }
    _updateImported(oldId) {
        const mappedId = oldId === null ? null : WorkflowImportIds.getNewId(oldId);
        if (mappedId !== null) {
            this._id = mappedId;
        }
        else if (oldId !== null && this.getEntrysByType(Entry.TYPE_START).length === 0) {
            this._id = WorkflowImportIds.changeNewId(oldId);
        }
        for (const uentry of this._entrys) {
            for (const olink of uentry.getLinkList().getLinks()) {
                const newId = olink.getEntryId() === '' ? null : WorkflowImportIds.getNewId(olink.getEntryId());
                if (newId !== null) {
                    olink.setEntryId(newId);
                }
            }
            uentry.setGroupEntryId(this._id);
        }
    }
    fromJson(data) {
        WorkflowImportIds.resetIdChanges();
        const oldId = typeof data.id === 'string' ? data.id : null;
        const nentrys = [];
        for (const aentry of Array.isArray(data.entrys) ? data.entrys : []) {
            if (typeof aentry.class === 'string') {
                const nentry = this._createEntry(aentry.class);
                nentry.fromJson(aentry);
                nentrys.push(nentry);
            }
        }
        for (const nentry of nentrys) {
            this._addImported(nentry);
        }
        this._updateImported(oldId);
    }
    getEntrysByClass(classname) {
        return this._entrys.filter((tentry) => tentry.getSourceClass() === classname);
    }
    getEntryById(id) {
        return this._entrys.find((tentry) => tentry.getId() === id) ?? null;
    }
    getEntrysByType(type) {
        return this._entrys.filter((tentry) => tentry.getType() === type);
    }
    checkStructur() {
        for (const tstart of this.getEntrysByType(Entry.TYPE_START)) {
            if (!this._checkStructurEntrys(tstart, new Set())) {
                return false;
            }
        }
        return true;
    }
    _checkStructurEntrys(entry, visited) {
        if (entry === null) {
            return false;
        }
        if (entry.getType() === Entry.TYPE_END || entry.getType() === Entry.TYPE_CONNECTOR || visited.has(entry.getId())) {
            return true;
        }
        visited.add(entry.getId());
        for (const nextEntryid of Object.values(entry.getLinks())) {
            if (!this._checkStructurEntrys(this.getEntryById(nextEntryid), visited)) {
                return false;
            }
        }
        visited.delete(entry.getId());
        return true;
    }
}
//# sourceMappingURL=EntryGroup.js.map