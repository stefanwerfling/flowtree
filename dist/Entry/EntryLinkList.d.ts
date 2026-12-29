import { EList, type IExportJson, type IImportJson } from '../Core/index.js';
import type { Entry } from './Entry.js';
import { EntryLink, type EntryLinkData } from './EntryLink.js';
export declare class EntryLinkList extends EList<EntryLink> implements IExportJson<EntryLinkData[]>, IImportJson<EntryLinkData[]> {
    addLink(link: EntryLink): void;
    addLinkTo(name: string, entry: string | Entry): void;
    createLink(): EntryLink;
    removeLink(link: EntryLink): boolean;
    getLinks(): EntryLink[];
    getLinksArray(): Record<string, string>;
    getEntryByLink(name: string): Entry | null;
    addAllByLinkList(linklist: EntryLinkList): void;
    getLinkByName(name: string): EntryLink | null;
    getLinkById(id: string): EntryLink | null;
    toJson(): EntryLinkData[];
    fromJson(data: EntryLinkData[]): void;
}
