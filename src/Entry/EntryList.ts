// Ported from PHP: Workflow/Entry/EntryList.php
import {EList} from '../Core/index.js';
import type {Entry} from './Entry.js';
import {EntryTypeRegistry} from './EntryTypeRegistry.js';

/**
 * EntryList - all known entries (the WorkflowManager holds one; links are resolved through it).
 *
 * New: an id index makes getEntry() (used for every link resolution) independent of the list size.
 * Entries added to the storage directly (bypassing addEntry()) are found by a linear fallback and indexed then.
 */
export class EntryList extends EList<Entry> {

    /**
     * Index id -> entry (first entry with that id, like the linear search).
     */
    protected _index: Map<string, Entry> = new Map<string, Entry>();

    public addEntry(entry: Entry): void {
        this._storage.addElement(entry);

        if (!this._index.has(entry.getId())) {
            this._index.set(entry.getId(), entry);
        }
    }

    /**
     * Remove an entry (new).
     * @param {Entry} entry
     * @returns {boolean}
     */
    public removeEntry(entry: Entry): boolean {
        const removed = this._storage.removeElement(entry);

        if (removed && this._index.get(entry.getId()) === entry) {
            // another entry with the same id (e.g. a cast copy) is found again by the fallback
            this._index.delete(entry.getId());
        }

        return removed;
    }

    /**
     * Entry by id.
     * @param {string} id
     * @returns {Entry|null}
     */
    public getEntry(id: string): Entry | null {
        const indexed = this._index.get(id);

        if (indexed !== undefined) {
            return indexed;
        }

        const entry = this._storage.getElements().find((tentry: Entry): boolean => tentry.getId() === id) ?? null;

        if (entry !== null) {
            this._index.set(id, entry);
        }

        return entry;
    }

    public getEntrys(): Entry[] {
        return this._storage.getElements();
    }

    public getEntrysByClass(classname: string): Entry[] {
        return this._storage.getElements().filter((entry: Entry): boolean => entry.getSourceClass() === classname);
    }

    /**
     * Create an entry by registered type name (see EntryTypeRegistry).
     * @param {string} entryclass
     * @param {boolean} addList add it to this list
     * @returns {Entry|null} null if the type is unknown
     */
    public createEntry(entryclass: string, addList: boolean = true): Entry | null {
        const entry = EntryTypeRegistry.create(entryclass);

        if (entry !== null && addList) {
            this.addEntry(entry);
        }

        return entry;
    }

    public getEntrysByGroupEntryId(id: string): Entry[] {
        return this._storage.getElements().filter((entry: Entry): boolean => entry.getGroupEntryId() === id);
    }

}