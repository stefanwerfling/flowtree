// Ported from PHP: Workflow/Entry/EntryParamList.php
import {
    EList,
    type IExportJson,
    type IImportJson
} from '../Core/index.js';
import {EntryParam, type EntryParamData} from './EntryParam.js';

/**
 * EntryParamList - the params of an entry.
 */
export class EntryParamList extends EList<EntryParam> implements IExportJson<EntryParamData[]>, IImportJson<EntryParamData[]> {

    /**
     * Add a param (params without name are ignored).
     * @param {EntryParam} param
     */
    public addParam(param: EntryParam): void {
        if (param.getName() === '') {
            return;
        }

        this._storage.addElement(param);
    }

    public addParamValue(name: string, value: unknown): void {
        const param = this.createParam();

        param.setName(name);
        param.setValue(value);

        this.addParam(param);
    }

    /**
     * Set the value of a param, adds it when missing (new, used by the built-in entries).
     * @param {string} name
     * @param {unknown} value
     */
    public setParamValue(name: string, value: unknown): void {
        const param = this.getParam(name);

        if (param === null) {
            this.addParamValue(name, value);
        } else {
            param.setValue(value);
        }
    }

    public addParamsArray(array: Record<string, unknown>): void {
        for (const [key, value] of Object.entries(array)) {
            this.addParamValue(key, value);
        }
    }

    public getParams(): EntryParam[] {
        return this._storage.getElements();
    }

    public existParam(param: EntryParam): boolean {
        return this.getParams().some((tparam: EntryParam): boolean => param.compare(tparam));
    }

    public getParam(name: string): EntryParam | null {
        return this.getParams().find((tparam: EntryParam): boolean => tparam.getName() === name) ?? null;
    }

    public getParamById(id: string): EntryParam | null {
        return this.getParams().find((tparam: EntryParam): boolean => tparam.getId() === id) ?? null;
    }

    public getParamsArray(): Record<string, unknown> {
        const array: Record<string, unknown> = {};

        for (const tparam of this.getParams()) {
            array[tparam.getName()] = tparam.getValue();
        }

        return array;
    }

    public removeParam(param: EntryParam): void {
        if (this.existParam(param)) {
            this._storage.removeElement(param);
        }
    }

    public createParam(): EntryParam {
        return new EntryParam();
    }

    public toJson(): EntryParamData[] {
        return this.getParams().map((param: EntryParam): EntryParamData => param.toJson());
    }

    public fromJson(data: EntryParamData[]): void {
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