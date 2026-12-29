import { EList } from '../Core/index.js';
import { EntryParam } from '../Entry/EntryParam.js';
import { ProcessParam } from './ProcessParam.js';
export class ProcessParamList extends EList {
    addParam(param) {
        this._storage.addElement(param);
    }
    addParamValue(name, value) {
        const param = new ProcessParam();
        param.setName(name);
        param.setValue(value);
        this.addParam(param);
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
    clear() {
        for (const param of [...this.getParams()]) {
            this.removeParam(param);
        }
    }
    clearAndUpdate(params) {
        this.clear();
        for (const [key, tparam] of Object.entries(params)) {
            if (tparam instanceof EntryParam || tparam instanceof ProcessParam) {
                this.addParamValue(tparam.getName(), tparam.getValue());
            }
            else {
                this.addParamValue(key, tparam);
            }
        }
    }
}
//# sourceMappingURL=ProcessParamList.js.map