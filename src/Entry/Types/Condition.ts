// Ported from PHP: Workflow/Entry/Types/Condition.php
import {Entry} from '../Entry.js';
import type {EntryExecuteResult, EntryParams} from '../IEntry.js';

/**
 * Condition - entry that picks one of several named links (see Entries/Equal).
 * Supports a timeout (setTimeout()): once passed, the "timeout" link is taken instead.
 */
export abstract class Condition extends Entry {

    protected override _type: string = Entry.TYPE_CONDITION;

    public abstract override execute(params: EntryParams): EntryExecuteResult;

}