import { Utils } from './Core/Utils.js';
export class WorkflowImportIds {
    static _idchanges = new Map();
    static changeNewId(oldid, newid = null) {
        const known = WorkflowImportIds._idchanges.get(oldid);
        if (known !== undefined) {
            return known;
        }
        const id = newid === null || newid === '' ? Utils.getPHPUuid() : newid;
        WorkflowImportIds._idchanges.set(oldid, id);
        return id;
    }
    static getNewId(oldid) {
        return WorkflowImportIds._idchanges.get(oldid) ?? null;
    }
    static resetIdChanges() {
        WorkflowImportIds._idchanges.clear();
    }
}
//# sourceMappingURL=WorkflowImportIds.js.map