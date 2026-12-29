// Ported from PHP: Workflow/Entry/EntryExceptionNext.php
import type {Entry} from './Entry.js';
import {EntryException} from './EntryException.js';
import type {EntryParams} from './IEntry.js';

/**
 * EntryExceptionNext - thrown by an entry to continue the process with another entry
 * (Process.execute() catches it and executes the next entry with the given params; avoids deep recursion).
 */
export class EntryExceptionNext extends EntryException {

    /**
     * Next entry.
     */
    protected _nextEntry: Entry;

    /**
     * Params.
     */
    protected _params: EntryParams;

    /**
     * Create (PHP `EntryExceptionNext::i($entry, $params)`).
     * @param {Entry} entry
     * @param {EntryParams} params
     * @returns {EntryExceptionNext}
     */
    public static create(entry: Entry, params: EntryParams): EntryExceptionNext {
        return new EntryExceptionNext(entry, params);
    }

    /**
     * Constructor.
     * @param {Entry} entry
     * @param {EntryParams} params
     */
    public constructor(entry: Entry, params: EntryParams) {
        super(`next entry: ${entry.getId()}`, 0);
        this._nextEntry = entry;
        this._params = params;
    }

    public getNextEntry(): Entry {
        return this._nextEntry;
    }

    public getParams(): EntryParams {
        return this._params;
    }

    /**
     * Throw this (no logging, it is control flow).
     */
    public override trigger(): never {
        // eslint-disable-next-line no-throw-literal -- `this` is an Error
        throw this;
    }

}