import { EntryTypeRegistry } from '../Entry/EntryTypeRegistry.js';
import { Action } from '../Entry/Types/Action.js';
export class FieldTo extends Action {
    static PARAM_FIELD_TO = 'fieldTo';
    constructor(id = null, fieldTo = null) {
        super(id);
        if (fieldTo !== null) {
            this.setFieldTo(fieldTo);
        }
    }
    setFieldTo(fieldTo) {
        this._params.setParamValue(FieldTo.PARAM_FIELD_TO, { ...fieldTo });
    }
    getFieldTo() {
        const value = this._params.getParam(FieldTo.PARAM_FIELD_TO)?.getValue();
        const fieldTo = {};
        if (typeof value === 'object' && value !== null) {
            for (const [key, tvalue] of Object.entries(value)) {
                fieldTo[key] = String(tvalue);
            }
        }
        return fieldTo;
    }
    execute(params) {
        if (!this._setStart(params)) {
            return undefined;
        }
        const nparams = { ...params };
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
//# sourceMappingURL=FieldTo.js.map