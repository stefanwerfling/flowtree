import { EList } from '../Core/index.js';
import type { Entry } from './Entry.js';
export declare class EntryList extends EList<Entry> {
    protected _index: Map<string, Entry>;
    addEntry(entry: Entry): void;
    removeEntry(entry: Entry): boolean;
    getEntry(id: string): Entry | null;
    getEntrys(): Entry[];
    getEntrysByClass(classname: string): Entry[];
    createEntry(entryclass: string, addList?: boolean): Entry | null;
    getEntrysByGroupEntryId(id: string): Entry[];
}
