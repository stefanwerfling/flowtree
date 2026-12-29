import { Entry } from '../Entry.js';
import type { EntryExecuteResult, EntryParams } from '../IEntry.js';
import type { Start } from './Start.js';
export declare class Connector extends Entry {
    static readonly LINK_CONNECTOR = "connector";
    protected _type: string;
    setStart(start: Start | string): void;
    getStartId(): string | null;
    execute(params: EntryParams): EntryExecuteResult;
    acceptLinks(): string[];
}
