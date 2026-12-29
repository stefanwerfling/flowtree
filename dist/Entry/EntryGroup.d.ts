import { type IExportJson, type IImportJson } from '../Core/index.js';
import { Entry, type EntryData } from './Entry.js';
export type EntryGroupData = {
    id: string | null;
    count: number;
    entrys: EntryData[];
};
export declare class EntryGroup implements IExportJson<EntryGroupData>, IImportJson<EntryGroupData> {
    protected _id: string | null;
    protected _entrys: Entry[];
    constructor(groupid?: string | null);
    getId(): string | null;
    getCount(): number;
    getEntrys(): Entry[];
    toJson(): EntryGroupData;
    protected _createEntry(sclass: string): Entry;
    protected _addImported(nentry: Entry): void;
    protected _updateImported(oldId: string | null): void;
    fromJson(data: EntryGroupData): void;
    getEntrysByClass(classname: string): Entry[];
    getEntryById(id: string): Entry | null;
    getEntrysByType(type: string): Entry[];
    checkStructur(): boolean;
    protected _checkStructurEntrys(entry: Entry | null, visited: Set<string>): boolean;
}
