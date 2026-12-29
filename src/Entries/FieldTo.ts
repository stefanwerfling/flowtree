// Ported from PHP: Workflow/Entries/FieldTo.php
import {EntryTypeRegistry} from '../Entry/EntryTypeRegistry.js';
import type {EntryExecuteResult, EntryParams} from '../Entry/IEntry.js';
import {Action} from '../Entry/Types/Action.js';

/**
 * FieldTo - action: renames params (old name -> new name) for the next entry.
 * The mapping is stored as entry param "fieldTo" so it is exported/imported.
 */
export class FieldTo extends Action {

    public static readonly PARAM_FIELD_TO = 'fieldTo';

    /**
     * Constructor.
     * @param {string|null} id
     * @param {Record<string, string>} fieldTo old name -> new name
     */
    public constructor(id: string | null = null, fieldTo: Record<string, string> | null = null) {
        super(id);

        if (fieldTo !== null) {
            this.setFieldTo(fieldTo);
        }
    }

    public setFieldTo(fieldTo: Record<string, string>): void {
        this._params.setParamValue(FieldTo.PARAM_FIELD_TO, {...fieldTo});
    }

    public getFieldTo(): Record<string, string> {
        const value = this._params.getParam(FieldTo.PARAM_FIELD_TO)?.getValue();
        const fieldTo: Record<string, string> = {};

        if (typeof value === 'object' && value !== null) {
            for (const [key, tvalue] of Object.entries(value)) {
                fieldTo[key] = String(tvalue);
            }
        }

        return fieldTo;
    }

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        const nparams: EntryParams = {...params};

        for (const [key, value] of Object.entries(this.getFieldTo())) {
            if (Object.hasOwn(nparams, key)) {
                nparams[value] = nparams[key];
                delete nparams[key];
            }
        }

        const entry = this.getLinkObject();

        this._setEnd();

        return this._executeNext(entry, nparams);
    }

}

EntryTypeRegistry.register('FieldTo', FieldTo);