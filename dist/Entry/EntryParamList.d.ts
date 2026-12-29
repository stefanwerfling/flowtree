import { EList, type IExportJson, type IImportJson } from '../Core/index.js';
import { EntryParam, type EntryParamData } from './EntryParam.js';
export declare class EntryParamList extends EList<EntryParam> implements IExportJson<EntryParamData[]>, IImportJson<EntryParamData[]> {
    addParam(param: EntryParam): void;
    addParamValue(name: string, value: unknown): void;
    setParamValue(name: string, value: unknown): void;
    addParamsArray(array: Record<string, unknown>): void;
    getParams(): EntryParam[];
    existParam(param: EntryParam): boolean;
    getParam(name: string): EntryParam | null;
    getParamById(id: string): EntryParam | null;
    getParamsArray(): Record<string, unknown>;
    removeParam(param: EntryParam): void;
    createParam(): EntryParam;
    toJson(): EntryParamData[];
    fromJson(data: EntryParamData[]): void;
}
