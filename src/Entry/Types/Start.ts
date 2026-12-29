// Ported from PHP: Workflow/Entry/Types/Start.php
import {Entry} from '../Entry.js';
import {EntryTypeRegistry} from '../EntryTypeRegistry.js';
import type {EntryExecuteResult, EntryParams} from '../IEntry.js';
import {Action} from './Action.js';

/**
 * Start - first entry of a workflow; its id is the group id.
 */
export class Start extends Action {

    protected override _type: string = Entry.TYPE_START;

    /**
     * Name.
     */
    protected _name: string = '';

    public setName(name: string): void {
        this._name = name;
    }

    public getName(): string {
        return this._name;
    }

    public execute(params: EntryParams = {}): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        const entry = this.getLinkObject();

        this._setEnd();

        return this._executeNext(entry, params);
    }

}

EntryTypeRegistry.register('Start', Start);