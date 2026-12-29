import { WorkflowImportIds } from '../WorkflowImportIds.js';
export class EntryParam {
    _id = null;
    _name = '';
    _value = '';
    constructor(id = null) {
        if (id !== null && id !== '') {
            this._id = id;
        }
    }
    getId() {
        return this._id;
    }
    setName(name) {
        this._name = name;
    }
    getName() {
        return this._name;
    }
    setValue(value) {
        this._value = value;
    }
    getValue() {
        return this._value;
    }
    compare(param) {
        return param.getName() === this.getName();
    }
    toJson() {
        return {
            id: this._id,
            name: this._name,
            value: this._value
        };
    }
    _importId(id) {
        if (id === '') {
            return;
        }
        this._id = WorkflowImportIds.changeNewId(id, this._id);
    }
    fromJson(data) {
        if (typeof data.id === 'string') {
            this._importId(data.id);
        }
        if (typeof data.name === 'string') {
            this._name = data.name;
        }
        if ('value' in data) {
            this._value = typeof data.value === 'string' ? data.value.trim() : data.value;
        }
    }
}
//# sourceMappingURL=EntryParam.js.map