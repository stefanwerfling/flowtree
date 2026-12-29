import { Entry } from '../Entry.js';
import type { EntryExecuteResult, EntryParams } from '../IEntry.js';
export declare abstract class Condition extends Entry {
    protected _type: string;
    abstract execute(params: EntryParams): EntryExecuteResult;
}
