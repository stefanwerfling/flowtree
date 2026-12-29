export class ProcessParam {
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
}
//# sourceMappingURL=ProcessParam.js.map