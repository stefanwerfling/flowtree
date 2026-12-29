import { Time } from './Time.js';
export class EntryInformation {
    _createrId = '';
    _createDate;
    _updaterId = '';
    _updateDate = null;
    constructor(createrId = null, createDate = null) {
        if (createrId !== null) {
            this._createrId = createrId;
        }
        if (createDate === null) {
            this._createDate = new Time();
            this._updateDate = this._createDate;
            this._updaterId = this._createrId;
        }
        else {
            this._createDate = createDate;
        }
    }
    getCreaterId() {
        return this._createrId;
    }
    getCreateDate() {
        return this._createDate;
    }
    setCreateDate(date) {
        this._createDate = date;
    }
    getUpdaterId() {
        return this._updaterId;
    }
    update(updaterId = null) {
        if (updaterId !== null) {
            this._updaterId = updaterId;
        }
        this._updateDate = new Time();
    }
    getUpdateDate() {
        return this._updateDate;
    }
    setUpdateDate(date) {
        this._updateDate = date;
    }
    isCreateAndUpdateDateCompare() {
        return this._updateDate !== null && this._createDate.getTimeStamp() === this._updateDate.getTimeStamp();
    }
    toJson() {
        return {
            createrId: this._createrId,
            createDate: this._createDate.getTimeStamp(),
            updaterId: this._updaterId,
            updateDate: this._updateDate === null ? null : this._updateDate.getTimeStamp()
        };
    }
    fromJson(data) {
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
//# sourceMappingURL=EntryInformation.js.map