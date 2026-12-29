// New: replaces logictree's EntryInformation (flowtree has no logictree dependency; no current-user lookup)
import {Time} from './Time.js';

/**
 * JSON form of an EntryInformation.
 */
export type EntryInformationData = {
    createrId?: string;
    createDate?: number;
    updaterId?: string;
    updateDate?: number | null;
};

/**
 * EntryInformation - creator / create date and updater / update date of an object.
 */
export class EntryInformation {

    protected _createrId: string = '';
    protected _createDate: Time;
    protected _updaterId: string = '';
    protected _updateDate: Time | null = null;

    /**
     * Constructor. Without a createDate, create and update date are now and the updater is the creator.
     * @param {string|null} createrId
     * @param {Time|null} createDate
     */
    public constructor(createrId: string | null = null, createDate: Time | null = null) {
        if (createrId !== null) {
            this._createrId = createrId;
        }

        if (createDate === null) {
            this._createDate = new Time();
            this._updateDate = this._createDate;
            this._updaterId = this._createrId;
        } else {
            this._createDate = createDate;
        }
    }

    public getCreaterId(): string {
        return this._createrId;
    }

    public getCreateDate(): Time {
        return this._createDate;
    }

    public setCreateDate(date: Time): void {
        this._createDate = date;
    }

    public getUpdaterId(): string {
        return this._updaterId;
    }

    /**
     * Mark as updated now.
     * @param {string|null} updaterId
     */
    public update(updaterId: string | null = null): void {
        if (updaterId !== null) {
            this._updaterId = updaterId;
        }

        this._updateDate = new Time();
    }

    public getUpdateDate(): Time | null {
        return this._updateDate;
    }

    public setUpdateDate(date: Time): void {
        this._updateDate = date;
    }

    /**
     * Do create and update date have the same timestamp?
     * @returns {boolean}
     */
    public isCreateAndUpdateDateCompare(): boolean {
        return this._updateDate !== null && this._createDate.getTimeStamp() === this._updateDate.getTimeStamp();
    }

    public toJson(): EntryInformationData {
        return {
            createrId: this._createrId,
            createDate: this._createDate.getTimeStamp(),
            updaterId: this._updaterId,
            updateDate: this._updateDate === null ? null : this._updateDate.getTimeStamp()
        };
    }

    public fromJson(data: EntryInformationData): void {
        if (data.createrId !== undefined) {
            this._createrId = data.createrId;
        }

        if (data.createDate !== undefined) {
            this._createDate = new Time(data.createDate);
        }

        if (data.updaterId !== undefined) {
            this._updaterId = data.updaterId;
        }

        if (data.updateDate !== undefined) {
            this._updateDate = data.updateDate === null ? null : new Time(data.updateDate);
        }
    }

}