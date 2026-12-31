import { FormFieldType, type FormSpec, type ParamSpec, ParamType } from '../Schemas/index.js';
export declare class ParamSpecs {
    static isWithin(candidate: string, path: string): boolean;
    static set(list: readonly ParamSpec[], ...specs: ParamSpec[]): ParamSpec[];
    static remove(list: readonly ParamSpec[], ...paths: string[]): ParamSpec[];
    static keepOnly(list: readonly ParamSpec[], keys: readonly string[]): ParamSpec[];
    static rename(list: readonly ParamSpec[], from: string, to: string): ParamSpec[];
    static copy(list: readonly ParamSpec[], from: string, to: string): ParamSpec[];
    static get(list: readonly ParamSpec[], path: string): ParamSpec | undefined;
    static typeOf(value: unknown): ParamType;
    static fromValue(path: string, value: unknown, depth?: number): ParamSpec[];
    static formType(type: FormFieldType): ParamType;
    static fromForm(form: FormSpec | undefined, prefix?: string): ParamSpec[];
    static union(lists: readonly (readonly ParamSpec[])[]): ParamSpec[];
    static equals(a: readonly ParamSpec[], b: readonly ParamSpec[]): boolean;
}
