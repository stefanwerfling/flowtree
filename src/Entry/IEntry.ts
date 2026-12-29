// Ported from PHP: Workflow/Entry/IEntry.php

/**
 * Params passed from entry to entry (PHP array by value: copy before you modify it).
 */
export type EntryParams = Record<string, unknown>;

/**
 * Result of an execute(): sync entries return nothing, async entries return a Promise
 * (run those with Process.executeAsync()).
 */
export type EntryExecuteResult = void | Promise<void>;

/**
 * IEntry
 */
export interface IEntry {
    execute(params: EntryParams): EntryExecuteResult;
}