import type { Entry } from './Entry.js';
import { EntryException } from './EntryException.js';
import type { EntryParams } from './IEntry.js';
export declare class EntryExceptionNext extends EntryException {
    protected _nextEntry: Entry;
    protected _params: EntryParams;
    static create(entry: Entry, params: EntryParams): EntryExceptionNext;
    constructor(entry: Entry, params: EntryParams);
    getNextEntry(): Entry;
    getParams(): EntryParams;
    trigger(): never;
}
