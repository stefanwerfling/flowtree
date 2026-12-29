import { type IExportJson, type IImportJson } from '../Core/index.js';
import type { Entry } from './Entry.js';
export type EntryLinkData = {
    id: string;
    name: string;
    entryid: string;
};
export declare class EntryLink implements IExportJson<EntryLinkData>, IImportJson<EntryLinkData> {
    protected _id: string;
    protected _name: string;
    protected _entry_id: string;
    constructor(id?: string | null);
    getId(): string;
    setName(name: string): void;
    getName(): string;
    setEntryId(entryId: string): void;
    getEntryId(): string;
    getEntry(): Entry | null;
    toJson(): EntryLinkData;
    fromJson(data: EntryLinkData): void;
}
