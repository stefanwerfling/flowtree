// Ported from PHP: Workflow/Entry/Types/Action.php
import {Entry} from '../Entry.js';
import type {EntryExecuteResult, EntryParams} from '../IEntry.js';

/**
 * Action - entry with exactly one outgoing link ("action"). Override execute():
 *
 * ```ts
 * public execute(params: EntryParams): EntryExecuteResult {
 *     if (!this._setStart(params)) { return undefined; }
 *     // ... work, maybe build new params ...
 *     const entry = this.getLinkObject(Action.LINK_ACTION);
 *     this._setEnd();
 *     return this._executeNext(entry, params);
 * }
 * ```
 */
export abstract class Action extends Entry {

    public static readonly LINK_ACTION = 'action';

    protected override _type: string = Entry.TYPE_ACTION;

    /**
     * Add the link (the name is always "action").
     * @param {string} _value ignored
     * @param {string|Entry} objectId
     */
    public override addLink(_value: string, objectId: string | Entry): void {
        super.addLink(Action.LINK_ACTION, objectId);
    }

    /**
     * Linked entry (the name is always "action").
     * @param {string} _value ignored
     * @returns {Entry|null}
     */
    public override getLinkObject(_value: string = Action.LINK_ACTION): Entry | null {
        return super.getLinkObject(Action.LINK_ACTION);
    }

    public abstract override execute(params: EntryParams): EntryExecuteResult;

}