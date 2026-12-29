// Ported from PHP: Workflow/Entry/EntryLink.php
import {
    type IExportJson,
    type IImportJson,
    Utils
} from '../Core/index.js';
import {WorkflowManager} from '../WorkflowManager.js';
import {WorkflowImportIds} from '../WorkflowImportIds.js';
import type {Entry} from './Entry.js';

/**
 * JSON form of a link.
 */
export type EntryLinkData = {
    id: string;
    name: string;
    entryid: string;
};

/**
 * EntryLink - named link to another entry (by id, resolved through the WorkflowManager entry list).
 */
export class EntryLink implements IExportJson<EntryLinkData>, IImportJson<EntryLinkData> {

    /**
     * Id.
     */
    protected _id: string;

    /**
     * Name.
     */
    protected _name: string = '';

    /**
     * Entry id.
     */
    protected _entry_id: string = '';

    /**
     * Constructor.
     * @param {string|null} id default a new UUID
     */
    public constructor(id: string | null = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
    }

    public getId(): string {
        return this._id;
    }

    public setName(name: string): void {
        this._name = name;
    }

    public getName(): string {
        return this._name;
    }

    public setEntryId(entryId: string): void {
        this._entry_id = entryId;
    }

    public getEntryId(): string {
        return this._entry_id;
    }

    /**
     * Linked entry from the WorkflowManager entry list.
     * @returns {Entry|null}
     */
    public getEntry(): Entry | null {
        if (this._entry_id !== '') {
            return WorkflowManager.getInstance().getEntryList().getEntry(this._entry_id);
        }

        return null;
    }

    public toJson(): EntryLinkData {
        return {
            id: this._id,
            name: this._name,
            entryid: this._entry_id
        };
    }

    public fromJson(data: EntryLinkData): void {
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