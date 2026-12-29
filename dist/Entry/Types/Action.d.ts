import { Entry } from '../Entry.js';
import type { EntryExecuteResult, EntryParams } from '../IEntry.js';
export declare abstract class Action extends Entry {
    static readonly LINK_ACTION = "action";
    protected _type: string;
    addLink(_value: string, objectId: string | Entry): void;
    getLinkObject(_value?: string): Entry | null;
    abstract execute(params: EntryParams): EntryExecuteResult;
}
