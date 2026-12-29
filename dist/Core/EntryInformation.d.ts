import { Time } from './Time.js';
export type EntryInformationData = {
    createrId?: string;
    createDate?: number;
    updaterId?: string;
    updateDate?: number | null;
};
export declare class EntryInformation {
    protected _createrId: string;
    protected _createDate: Time;
    protected _updaterId: string;
    protected _updateDate: Time | null;
    constructor(createrId?: string | null, createDate?: Time | null);
    getCreaterId(): string;
    getCreateDate(): Time;
    setCreateDate(date: Time): void;
    getUpdaterId(): string;
    update(updaterId?: string | null): void;
    getUpdateDate(): Time | null;
    setUpdateDate(date: Time): void;
    isCreateAndUpdateDateCompare(): boolean;
    toJson(): EntryInformationData;
    fromJson(data: EntryInformationData): void;
}
