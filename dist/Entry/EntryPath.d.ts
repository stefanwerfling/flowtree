import type { Entry } from './Entry.js';
import type { EntryGroup } from './EntryGroup.js';
export declare class EntryPath {
    static readonly SEARCH_TYPE = 1;
    static readonly SEARCH_CLASS = 2;
    protected _group: EntryGroup;
    protected _searchEntrys: Map<string, string[]>;
    protected _searchLinks: Map<string, string[]>;
    protected _idstack: Set<string>;
    protected _maxDeep: number;
    constructor(group: EntryGroup);
    setMaxDeep(max?: number): void;
    findEntry(startEntryId: string, search: string, searchType?: number, searchPrev?: boolean): Entry | null;
    findNextEntry(startEntryId: string, search: string, searchType?: number, searchPrev?: boolean): Entry | null;
    findEntryO(entry: Entry, search: string, searchType?: number, searchPrev?: boolean, deep?: number): Entry | null;
    findNextEntry0(entry: Entry, search: string, searchType?: number, searchPrev?: boolean, deep?: number): Entry | null;
    protected _findEntryO(entry: Entry, search: string, searchType: number, searchPrev: boolean, deep: number): Entry | null;
    protected _resolve(entry: Entry, ids: string[] | undefined): Entry[] | null;
    protected _getNextEntrys(entry: Entry): Entry[] | null;
    protected _getPrevEntrys(entry: Entry): Entry[] | null;
    getPrevEntrys(entry: Entry): Entry[] | null;
    getNextEntrys(entry: Entry): Entry[] | null;
}
