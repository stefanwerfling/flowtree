import { EntryTypeRegistry } from '../Entry/EntryTypeRegistry.js';
import { Condition } from '../Entry/Types/Condition.js';
export class Equal extends Condition {
    static LINK_TRUE = 'true';
    static LINK_FALSE = 'false';
    static PARAM_CHECK_FIELD = 'checkField';
    static PARAM_CHECK_VALUE = 'checkValue';
    constructor(id = null, checkField = null, checkValue = null) {
        super(id);
        if (checkField !== null) {
            this.setCheckField(checkField);
        }
        if (checkValue !== null) {
            this.setCheckValue(checkValue);
        }
    }
    setCheckField(field) {
        this._params.setParamValue(Equal.PARAM_CHECK_FIELD, field);
    }
    getCheckField() {
        return String(this._params.getParam(Equal.PARAM_CHECK_FIELD)?.getValue() ?? '');
    }
    setCheckValue(value) {
        this._params.setParamValue(Equal.PARAM_CHECK_VALUE, value);
    }
    getCheckValue() {
        return String(this._params.getParam(Equal.PARAM_CHECK_VALUE)?.getValue() ?? '');
    }
    execute(params) {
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
    acceptLinks() {
        return [Equal.LINK_FALSE, Equal.LINK_TRUE];
    }
}
EntryTypeRegistry.register('Equal', Equal);
//# sourceMappingURL=Equal.js.map