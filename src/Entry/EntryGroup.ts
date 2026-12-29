// Ported from PHP: Workflow/Entry/EntryGroup.php
import {
    type IExportJson,
    type IImportJson
} from '../Core/index.js';
import {WorkflowManager} from '../WorkflowManager.js';
import {WorkflowImportIds} from '../WorkflowImportIds.js';
import {Entry, type EntryData} from './Entry.js';
import {EntryException} from './EntryException.js';

/**
 * JSON form of a workflow (group).
 */
export type EntryGroupData = {
    id: string | null;
    count: number;
    entrys: EntryData[];
};

/**
 * EntryGroup - one workflow: the start entry plus all entries whose group entry id is the start id.
 * This is the unit of JSON import and export.
 */
export class EntryGroup implements IExportJson<EntryGroupData>, IImportJson<EntryGroupData> {

    /**
     * Id (= id of the start entry).
     */
    protected _id: string | null = null;

    /**
     * Entries.
     */
    protected _entrys: Entry[] = [];

    /**
     * Constructor: collect the group from the WorkflowManager entry list.
     * @param {string|null} groupid id of the start entry, null for an empty group (import)
     */
    public constructor(groupid: string | null = null) {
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

    public getId(): string | null {
        return this._id;
    }

    public getCount(): number {
        return this._entrys.length;
    }

    public getEntrys(): Entry[] {
        return this._entrys;
    }

    public toJson(): EntryGroupData {
        return {
            id: this._id,
            count: this.getCount(),
            entrys: this._entrys.map((entry: Entry): EntryData => entry.toJson())
        };
    }

    /**
     * Create an imported entry by its class, throws if the type is not registered.
     * @param {string} sclass
     * @returns {Entry}
     */
    protected _createEntry(sclass: string): Entry {
        const nentry = WorkflowManager.getInstance().getEntryList().createEntry(sclass, false);

        if (nentry === null) {
            return EntryException.i(EntryException.UNKNOWN_CLASS).addVariable(sclass).trigger();
        }

        return nentry;
    }

    /**
     * Add an imported entry to the manager list and this group.
     * @param {Entry} nentry
     */
    protected _addImported(nentry: Entry): void {
        WorkflowManager.getInstance().getEntryList().addEntry(nentry);

        if (nentry.getType() === Entry.TYPE_START) {
            this._id = nentry.getId();
        }

        this._entrys.push(nentry);
    }

    /**
     * Rewrite the link targets of imported entries to their new ids and set the group id.
     * Targets outside the import (e.g. a Connector to the start of another workflow) are kept.
     * @param {string|null} oldId group id of the imported data
     */
    protected _updateImported(oldId: string | null): void {
        // group id: the new id of the imported group id (= start), else the imported start (_addImported), else a fresh id
        const mappedId = oldId === null ? null : WorkflowImportIds.getNewId(oldId);

        if (mappedId !== null) {
            this._id = mappedId;
        } else if (oldId !== null && this.getEntrysByType(Entry.TYPE_START).length === 0) {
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

    /**
     * Import a workflow from its JSON form.
     * @param {EntryGroupData} data
     * @throws {EntryException} UNKNOWN_CLASS
     */
    public fromJson(data: EntryGroupData): void {
        WorkflowImportIds.resetIdChanges();

        // mapped after the entries: the start registers its own new id first
        const oldId = typeof data.id === 'string' ? data.id : null;
        const nentrys: Entry[] = [];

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

    public getEntrysByClass(classname: string): Entry[] {
        return this._entrys.filter((tentry: Entry): boolean => tentry.getSourceClass() === classname);
    }

    public getEntryById(id: string): Entry | null {
        return this._entrys.find((tentry: Entry): boolean => tentry.getId() === id) ?? null;
    }

    public getEntrysByType(type: string): Entry[] {
        return this._entrys.filter((tentry: Entry): boolean => tentry.getType() === type);
    }

    /**
     * Check the structure: every path from every start reaches an end (all links set).
     * @returns {boolean}
     */
    public checkStructur(): boolean {
        for (const tstart of this.getEntrysByType(Entry.TYPE_START)) {
            if (!this._checkStructurEntrys(tstart, new Set<string>())) {
                return false;
            }
        }

        return true;
    }

    /**
     * Check one entry recursively; a cycle (entry already on the path) counts as ok.
     * @param {Entry|null} entry
     * @param {Set<string>} visited
     * @returns {boolean}
     */
    protected _checkStructurEntrys(entry: Entry | null, visited: Set<string>): boolean {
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