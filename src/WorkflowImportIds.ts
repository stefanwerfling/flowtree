// Ported from PHP: Workflow/WorkflowSimpleXml.php (only the id remapping table; XML support was dropped)
import {Utils} from './Core/Utils.js';

/**
 * WorkflowImportIds - id remapping table (old id -> new id) of the current workflow import:
 * every imported entry/link/param gets a fresh id, links are rewritten through this table.
 */
export class WorkflowImportIds {

    /**
     * Id changes (old id -> new id) of the current import.
     */
    protected static _idchanges: Map<string, string> = new Map<string, string>();

    /**
     * Return the new id for an old id; registers the mapping (to `newid` or a fresh UUID) when unknown.
     * @param {string} oldid
     * @param {string|null} newid
     * @returns {string}
     */
    public static changeNewId(oldid: string, newid: string | null = null): string {
        const known = WorkflowImportIds._idchanges.get(oldid);

        if (known !== undefined) {
            return known;
        }

        const id = newid === null || newid === '' ? Utils.getPHPUuid() : newid;

        WorkflowImportIds._idchanges.set(oldid, id);

        return id;
    }

    /**
     * New id for an old id of the current import, null if the id was not imported (no side effect).
     * @param {string} oldid
     * @returns {string|null}
     */
    public static getNewId(oldid: string): string | null {
        return WorkflowImportIds._idchanges.get(oldid) ?? null;
    }

    /**
     * Reset the id table (called at the start of every EntryGroup import).
     */
    public static resetIdChanges(): void {
        WorkflowImportIds._idchanges.clear();
    }

}