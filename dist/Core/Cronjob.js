import { Logger } from './Logger/Logger.js';
import { Time } from './Time.js';
import { Utils } from './Utils.js';
export class Cronjob {
    _id;
    _activ = false;
    _nextRunDate = null;
    _priority = 0;
    constructor(id = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
    }
    _getLogger() {
        return Logger.getChildLogger(this.constructor.name);
    }
    getId() {
        return this._id;
    }
    getNextRunDate() {
        return this._nextRunDate;
    }
    setNextRunDate(date) {
        this._nextRunDate = date;
    }
    isDue(now = Time.time()) {
        return this._nextRunDate === null || this._nextRunDate.getTimeStamp() <= now;
    }
    isActiv() {
        return this._activ;
    }
    setActiv(activ = true) {
        this._activ = activ;
    }
    getPriority() {
        return this._priority;
    }
    setPriority(priority) {
        this._priority = Math.trunc(priority);
    }
    exec() {
        this._getLogger().info(`exec cronjob by id: ${this.getId()}`);
        this._updateNextRunDate();
        return true;
    }
    _updateNextRunDate() {
    }
}
//# sourceMappingURL=Cronjob.js.map