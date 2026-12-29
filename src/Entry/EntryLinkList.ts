// Ported from PHP: Workflow/Entry/EntryLinkList.php
import {
    EList,
    type IExportJson,
    type IImportJson
} from '../Core/index.js';
import type {Entry} from './Entry.js';
import {EntryLink, type EntryLinkData} from './EntryLink.js';

/**
 * EntryLinkList - the outgoing links of an entry.
 */
export class EntryLinkList extends EList<EntryLink> implements IExportJson<EntryLinkData[]>, IImportJson<EntryLinkData[]> {

    public addLink(link: EntryLink): void {
        this._storage.addElement(link);
    }

    /**
     * Create a link and add it.
     * @param {string} name
     * @param {string|Entry} entry entry or entry id
     */
    public addLinkTo(name: string, entry: string | Entry): void {
        const link = new EntryLink();

        link.setName(name);
        link.setEntryId(typeof entry === 'string' ? entry : entry.getId());

        this.addLink(link);
    }

    public createLink(): EntryLink {
        const link = new EntryLink();

        this.addLink(link);

        return link;
    }

    /**
     * Remove a link.
     * @param {EntryLink} link
     * @returns {boolean}
     */
    public removeLink(link: EntryLink): boolean {
        return this._storage.removeElement(link);
    }

    public getLinks(): EntryLink[] {
        return this._storage.getElements();
    }

    /**
     * Links as name -> entry id (last wins on duplicate names, like the PHP array).
     * @returns {Record<string, string>}
     */
    public getLinksArray(): Record<string, string> {
        const array: Record<string, string> = {};

        for (const link of this.getLinks()) {
            array[link.getName()] = link.getEntryId();
        }

        return array;
    }

    /**
     * Linked entry by link name (case-insensitive).
     * @param {string} name
     * @returns {Entry|null}
     */
    public getEntryByLink(name: string): Entry | null {
        return this.getLinkByName(name)?.getEntry() ?? null;
    }

    public addAllByLinkList(linklist: EntryLinkList): void {
        for (const link of linklist.getLinks()) {
            this.addLink(link);
        }
    }

    /**
     * Link by name (case-insensitive).
     * @param {string} name
     * @returns {EntryLink|null}
     */
    public getLinkByName(name: string): EntryLink | null {
        const lname = name.toLowerCase();

        return this.getLinks().find((link: EntryLink): boolean => link.getName().toLowerCase() === lname) ?? null;
    }

    /**
     * Link by id (case-insensitive).
     * @param {string} id
     * @returns {EntryLink|null}
     */
    public getLinkById(id: string): EntryLink | null {
        const lid = id.toLowerCase();

        return this.getLinks().find((link: EntryLink): boolean => link.getId().toLowerCase() === lid) ?? null;
    }

    public toJson(): EntryLinkData[] {
        return this.getLinks().map((link: EntryLink): EntryLinkData => link.toJson());
    }

    public fromJson(data: EntryLinkData[]): void {
        if (Array.isArray(data)) {
            for (const value of data) {
                if (typeof value === 'object' && value !== null) {
                    this.createLink().fromJson(value);
                }
            }
        }
    }

}