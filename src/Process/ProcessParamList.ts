// Ported from PHP: Workflow/Process/ProcessParamList.php
import {EList} from '../Core/index.js';
import {EntryParam} from '../Entry/EntryParam.js';
import {ProcessParam} from './ProcessParam.js';

/**
 * ProcessParamList - params stored on a process (merged into the params of every Process.execute()).
 */
export class ProcessParamList extends EList<ProcessParam> {

    public addParam(param: ProcessParam): void {
        this._storage.addElement(param);
    }

    public addParamValue(name: string, value: unknown): void {
        const param = new ProcessParam();

        param.setName(name);
        param.setValue(value);

        this.addParam(param);
    }

    public addParamsArray(array: Record<string, unknown>): void {
        for (const [key, value] of Object.entries(array)) {
            this.addParamValue(key, value);
        }
    }

    public getParams(): ProcessParam[] {
        return this._storage.getElements();
    }

    public existParam(param: ProcessParam): boolean {
        return this.getParams().some((tparam: ProcessParam): boolean => param.compare(tparam));
    }

    public getParam(name: string): ProcessParam | null {
        return this.getParams().find((tparam: ProcessParam): boolean => tparam.getName() === name) ?? null;
    }

    public getParamById(id: string): ProcessParam | null {
        return this.getParams().find((tparam: ProcessParam): boolean => tparam.getId() === id) ?? null;
    }

    public getParamsArray(): Record<string, unknown> {
        const array: Record<string, unknown> = {};

        for (const tparam of this.getParams()) {
            array[tparam.getName()] = tparam.getValue();
        }

        return array;
    }

    public removeParam(param: ProcessParam): void {
        if (this.existParam(param)) {
            this._storage.removeElement(param);
        }
    }

    public clear(): void {
        for (const param of [...this.getParams()]) {
            this.removeParam(param);
        }
    }

    /**
     * Replace all params; values that are EntryParam/ProcessParam objects contribute their own name/value.
     * @param {Record<string, unknown>} params
     */
    public clearAndUpdate(params: Record<string, unknown>): void {
        this.clear();

        for (const [key, tparam] of Object.entries(params)) {
            if (tparam instanceof EntryParam || tparam instanceof ProcessParam) {
                this.addParamValue(tparam.getName(), tparam.getValue());
            } else {
                this.addParamValue(key, tparam);
            }
        }
    }

}