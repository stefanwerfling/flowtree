// Ported from PHP: Workflow/Entry/EntryPath.php
import type {Entry} from './Entry.js';
import type {EntryGroup} from './EntryGroup.js';

/**
 * EntryPath - search entries along the links of a group (backwards to the predecessors or forwards).
 */
export class EntryPath {

    public static readonly SEARCH_TYPE = 1;
    public static readonly SEARCH_CLASS = 2;

    /**
     * Group.
     */
    protected _group: EntryGroup;

    /**
     * entry id -> linked entry ids.
     */
    protected _searchEntrys: Map<string, string[]> = new Map<string, string[]>();

    /**
     * entry id -> ids of the entries linking to it.
     */
    protected _searchLinks: Map<string, string[]> = new Map<string, string[]>();

    /**
     * Ids visited by the current search.
     */
    protected _idstack: Set<string> = new Set<string>();

    /**
     * Max deep for search.
     */
    protected _maxDeep: number = 20;

    /**
     * Constructor.
     * @param {EntryGroup} group
     */
    public constructor(group: EntryGroup) {
        this._group = group;

        for (const entry of group.getEntrys()) {
            const linksto: string[] = [];

            for (const nextEntryid of Object.values(entry.getLinks())) {
                linksto.push(nextEntryid);

                const prev = this._searchLinks.get(nextEntryid);

                if (prev === undefined) {
                    this._searchLinks.set(nextEntryid, [entry.getId()]);
                } else {
                    prev.push(entry.getId());
                }
            }

            this._searchEntrys.set(entry.getId(), linksto);
        }
    }

    public setMaxDeep(max: number = 20): void {
        this._maxDeep = Math.trunc(max);
    }

    /**
     * Start a search at an entry id (resets the id stack).
     * @param {string} startEntryId
     * @param {string} search class (type name) or type
     * @param {number} searchType SEARCH_CLASS or SEARCH_TYPE
     * @param {boolean} searchPrev true: predecessors, false: successors
     * @returns {Entry|null}
     */
    public findEntry(startEntryId: string, search: string, searchType: number = EntryPath.SEARCH_CLASS, searchPrev: boolean = true): Entry | null {
        const centry = this._group.getEntryById(startEntryId);

        return centry === null ? null : this.findEntryO(centry, search, searchType, searchPrev);
    }

    /**
     * Continue a search with the current id stack (finds the next match).
     * @param {string} startEntryId
     * @param {string} search
     * @param {number} searchType
     * @param {boolean} searchPrev
     * @returns {Entry|null}
     */
    public findNextEntry(startEntryId: string, search: string, searchType: number = EntryPath.SEARCH_CLASS, searchPrev: boolean = true): Entry | null {
        const centry = this._group.getEntryById(startEntryId);

        return centry === null ? null : this.findNextEntry0(centry, search, searchType, searchPrev);
    }

    public findEntryO(entry: Entry, search: string, searchType: number = EntryPath.SEARCH_CLASS, searchPrev: boolean = true, deep: number = 0): Entry | null {
        this._idstack = new Set<string>();
        return this._findEntryO(entry, search, searchType, searchPrev, deep);
    }

    public findNextEntry0(entry: Entry, search: string, searchType: number = EntryPath.SEARCH_CLASS, searchPrev: boolean = true, deep: number = 0): Entry | null {
        return this._findEntryO(entry, search, searchType, searchPrev, deep);
    }

    protected _findEntryO(entry: Entry, search: string, searchType: number, searchPrev: boolean, deep: number): Entry | null {
        const tentrys = searchPrev ? this._getPrevEntrys(entry) : this._getNextEntrys(entry);

        if (tentrys === null) {
            return null;
        }

        for (const tentry of tentrys) {
            if (this._idstack.has(tentry.getId())) {
                continue;
            }

            this._idstack.add(tentry.getId());

            if (searchType === EntryPath.SEARCH_CLASS && tentry.getSourceClass() === search) {
                return tentry;
            }

            if (searchType === EntryPath.SEARCH_TYPE && tentry.getType() === search) {
                return tentry;
            }

            if (deep === this._maxDeep) {
                return null;
            }

            const ret = this._findEntryO(tentry, search, searchType, searchPrev, deep + 1);

            if (ret !== null) {
                return ret;
            }
        }

        return null;
    }

    /**
     * Entries of the group for ids (never the entry itself, unknown ids skipped).
     * @param {Entry} entry
     * @param {string[]|undefined} ids
     * @returns {Entry[]|null}
     */
    protected _resolve(entry: Entry, ids: string[] | undefined): Entry[] | null {
        if (ids === undefined) {
            return null;
        }

        const entrys: Entry[] = [];

        for (const id of ids) {
            if (id !== entry.getId()) {
                const tentry = this._group.getEntryById(id);

                if (tentry !== null) {
                    entrys.push(tentry);
                }
            }
        }

        return entrys;
    }

    protected _getNextEntrys(entry: Entry): Entry[] | null {
        return this._resolve(entry, this._searchEntrys.get(entry.getId()));
    }

    protected _getPrevEntrys(entry: Entry): Entry[] | null {
        return this._resolve(entry, this._searchLinks.get(entry.getId()));
    }

    public getPrevEntrys(entry: Entry): Entry[] | null {
        return this._getPrevEntrys(entry);
    }

    public getNextEntrys(entry: Entry): Entry[] | null {
        return this._getNextEntrys(entry);
    }

}