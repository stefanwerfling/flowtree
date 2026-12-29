// Ported from PHP: Workflow/Entries/Equal.php
import {EntryTypeRegistry} from '../Entry/EntryTypeRegistry.js';
import type {EntryExecuteResult, EntryParams} from '../Entry/IEntry.js';
import {Condition} from '../Entry/Types/Condition.js';

/**
 * Equal - condition: link "true" when params[checkField] equals checkValue (case-insensitive), else "false".
 * Field and value are stored as entry params (checkField/checkValue) so they are exported/imported.
 */
export class Equal extends Condition {

    public static readonly LINK_TRUE = 'true';
    public static readonly LINK_FALSE = 'false';

    public static readonly PARAM_CHECK_FIELD = 'checkField';
    public static readonly PARAM_CHECK_VALUE = 'checkValue';

    /**
     * Constructor.
     * @param {string|null} id
     * @param {string|null} checkField
     * @param {string|null} checkValue
     */
    public constructor(id: string | null = null, checkField: string | null = null, checkValue: string | null = null) {
        super(id);

        if (checkField !== null) {
            this.setCheckField(checkField);
        }

        if (checkValue !== null) {
            this.setCheckValue(checkValue);
        }
    }

    public setCheckField(field: string): void {
        this._params.setParamValue(Equal.PARAM_CHECK_FIELD, field);
    }

    public getCheckField(): string {
        return String(this._params.getParam(Equal.PARAM_CHECK_FIELD)?.getValue() ?? '');
    }

    public setCheckValue(value: string): void {
        this._params.setParamValue(Equal.PARAM_CHECK_VALUE, value);
    }

    public getCheckValue(): string {
        return String(this._params.getParam(Equal.PARAM_CHECK_VALUE)?.getValue() ?? '');
    }

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        let linkname = Equal.LINK_FALSE;
        const field = this.getCheckField();

        if (Object.hasOwn(params, field) && String(params[field]).toLowerCase() === this.getCheckValue().toLowerCase()) {
            linkname = Equal.LINK_TRUE;
        }

        const entry = this.getLinkObject(linkname);

        this._setEnd();

        return this._executeNext(entry, params);
    }

    public override acceptLinks(): string[] {
        return [Equal.LINK_FALSE, Equal.LINK_TRUE];
    }

}

EntryTypeRegistry.register('Equal', Equal);