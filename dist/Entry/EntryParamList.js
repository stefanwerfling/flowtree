import { EList } from '../Core/index.js';
import { EntryParam } from './EntryParam.js';
export class EntryParamList extends EList {
    addParam(param) {
        if (param.getName() === '') {
            return;
        }
        this._storage.addElement(param);
    }
    addParamValue(name, value) {
        const param = this.createParam();
        param.setName(name);
        param.setValue(value);
        this.addParam(param);
    }
    setParamValue(name, value) {
        const param = this.getParam(name);
        if (param === null) {
            this.addParamValue(name, value);
        }
        else {
            param.setValue(value);
        }
    }
    addParamsArray(array) {
        for (const [key, value] of Object.entries(array)) {
            this.addParamValue(key, value);
        }
    }
    getParams() {
        return this._storage.getElements();
    }
    existParam(param) {
        return this.getParams().some((tparam) => param.compare(tparam));
    }
    getParam(name) {
        return this.getParams().find((tparam) => tparam.getName() === name) ?? null;
    }
    getParamById(id) {
        return this.getParams().find((tparam) => tparam.getId() === id) ?? null;
    }
    getParamsArray() {
        const array = {};
        for (const tparam of this.getParams()) {
            array[tparam.getName()] = tparam.getValue();
        }
        return array;
    }
    removeParam(param) {
        if (this.existParam(param)) {
            this._storage.removeElement(param);
        }
    }
    createParam() {
        return new EntryParam();
    }
    toJson() {
        return this.getParams().map((param) => param.toJson());
    }
    fromJson(data) {
        if (Array.isArray(data)) {
            for (const value of data) {
                if (typeof value === 'object' && value !== null) {
                    const tparam = this.createParam();
                    tparam.fromJson(value);
                    this.addParam(tparam);
                }
            }
        }
    }
}
//# sourceMappingURL=EntryParamList.js.map