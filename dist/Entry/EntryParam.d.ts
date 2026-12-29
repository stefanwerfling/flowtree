import { type IExportJson, type IImportJson } from '../Core/index.js';
export type EntryParamData = {
    id: string | null;
    name: string;
    value: unknown;
};
export declare class EntryParam implements IExportJson<EntryParamData>, IImportJson<EntryParamData> {
    protected _id: string | null;
    protected _name: string;
    protected _value: unknown;
    constructor(id?: string | null);
    getId(): string | null;
    setName(name: string): void;
    getName(): string;
    setValue(value: unknown): void;
    getValue(): unknown;
    compare(param: EntryParam): boolean;
    toJson(): EntryParamData;
    protected _importId(id: string): void;
    fromJson(data: EntryParamData): void;
}
