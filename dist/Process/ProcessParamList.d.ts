import { EList } from '../Core/index.js';
import { ProcessParam } from './ProcessParam.js';
export declare class ProcessParamList extends EList<ProcessParam> {
    addParam(param: ProcessParam): void;
    addParamValue(name: string, value: unknown): void;
    addParamsArray(array: Record<string, unknown>): void;
    getParams(): ProcessParam[];
    existParam(param: ProcessParam): boolean;
    getParam(name: string): ProcessParam | null;
    getParamById(id: string): ProcessParam | null;
    getParamsArray(): Record<string, unknown>;
    removeParam(param: ProcessParam): void;
    clear(): void;
    clearAndUpdate(params: Record<string, unknown>): void;
}
