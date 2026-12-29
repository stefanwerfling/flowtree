export class EntryPath {
    static SEARCH_TYPE = 1;
    static SEARCH_CLASS = 2;
    _group;
    _searchEntrys = new Map();
    _searchLinks = new Map();
    _idstack = new Set();
    _maxDeep = 20;
    constructor(group) {
        this._group = group;
        for (const entry of group.getEntrys()) {
            const linksto = [];
            for (const nextEntryid of Object.values(entry.getLinks())) {
                linksto.push(nextEntryid);
                const prev = this._searchLinks.get(nextEntryid);
                if (prev === undefined) {
                    this._searchLinks.set(nextEntryid, [entry.getId()]);
                }
                else {
                    prev.push(entry.getId());
                }
            }
            this._searchEntrys.set(entry.getId(), linksto);
        }
    }
    setMaxDeep(max = 20) {
        this._maxDeep = Math.trunc(max);
    }
    findEntry(startEntryId, search, searchType = EntryPath.SEARCH_CLASS, searchPrev = true) {
        const centry = this._group.getEntryById(startEntryId);
        return centry === null ? null : this.findEntryO(centry, search, searchType, searchPrev);
    }
    findNextEntry(startEntryId, search, searchType = EntryPath.SEARCH_CLASS, searchPrev = true) {
        const centry = this._group.getEntryById(startEntryId);
        return centry === null ? null : this.findNextEntry0(centry, search, searchType, searchPrev);
    }
    findEntryO(entry, search, searchType = EntryPath.SEARCH_CLASS, searchPrev = true, deep = 0) {
        this._idstack = new Set();
        return this._findEntryO(entry, search, searchType, searchPrev, deep);
    }
    findNextEntry0(entry, search, searchType = EntryPath.SEARCH_CLASS, searchPrev = true, deep = 0) {
        return this._findEntryO(entry, search, searchType, searchPrev, deep);
    }
    _findEntryO(entry, search, searchType, searchPrev, deep) {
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
    _resolve(entry, ids) {
        if (ids === undefined) {
            return null;
        }
        const entrys = [];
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
    _getNextEntrys(entry) {
        return this._resolve(entry, this._searchEntrys.get(entry.getId()));
    }
    _getPrevEntrys(entry) {
        return this._resolve(entry, this._searchLinks.get(entry.getId()));
    }
    getPrevEntrys(entry) {
        return this._getPrevEntrys(entry);
    }
    getNextEntrys(entry) {
        return this._getNextEntrys(entry);
    }
}
//# sourceMappingURL=EntryPath.js.map