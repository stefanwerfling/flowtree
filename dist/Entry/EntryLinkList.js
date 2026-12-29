import { EList } from '../Core/index.js';
import { EntryLink } from './EntryLink.js';
export class EntryLinkList extends EList {
    addLink(link) {
        this._storage.addElement(link);
    }
    addLinkTo(name, entry) {
        const link = new EntryLink();
        link.setName(name);
        link.setEntryId(typeof entry === 'string' ? entry : entry.getId());
        this.addLink(link);
    }
    createLink() {
        const link = new EntryLink();
        this.addLink(link);
        return link;
    }
    removeLink(link) {
        return this._storage.removeElement(link);
    }
    getLinks() {
        return this._storage.getElements();
    }
    getLinksArray() {
        const array = {};
        for (const link of this.getLinks()) {
            array[link.getName()] = link.getEntryId();
        }
        return array;
    }
    getEntryByLink(name) {
        return this.getLinkByName(name)?.getEntry() ?? null;
    }
    addAllByLinkList(linklist) {
        for (const link of linklist.getLinks()) {
            this.addLink(link);
        }
    }
    getLinkByName(name) {
        const lname = name.toLowerCase();
        return this.getLinks().find((link) => link.getName().toLowerCase() === lname) ?? null;
    }
    getLinkById(id) {
        const lid = id.toLowerCase();
        return this.getLinks().find((link) => link.getId().toLowerCase() === lid) ?? null;
    }
    toJson() {
        return this.getLinks().map((link) => link.toJson());
    }
    fromJson(data) {
        if (Array.isArray(data)) {
            for (const value of data) {
                if (typeof value === 'object' && value !== null) {
                    this.createLink().fromJson(value);
                }
            }
        }
    }
}
//# sourceMappingURL=EntryLinkList.js.map