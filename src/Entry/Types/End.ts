// Ported from PHP: Workflow/Entry/Types/End.php
import {WorkflowManager} from '../../WorkflowManager.js';
import {Entry} from '../Entry.js';
import {EntryTypeRegistry} from '../EntryTypeRegistry.js';
import type {EntryExecuteResult, EntryParams} from '../IEntry.js';
import {Action} from './Action.js';

/**
 * End - last entry of a workflow; ends the active process and keeps the params as result.
 */
export class End extends Action {

    protected override _type: string = Entry.TYPE_END;

    /**
     * Result (the params End was executed with).
     */
    protected _result: EntryParams = {};

    public execute(params: EntryParams = {}): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        this._result = params;
        this._setEnd();

        WorkflowManager.getInstance().getActivProcess()?.setWorkflowEnd(this);

        return undefined;
    }

    public getResult(): EntryParams {
        return this._result;
    }

}

EntryTypeRegistry.register('End', End);