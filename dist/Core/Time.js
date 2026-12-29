export class Time {
    _timestamp;
    static time() {
        return Math.floor(Date.now() / 1000);
    }
    constructor(timestamp = null) {
        this._timestamp = timestamp === null || timestamp === 0 ? Time.time() : Math.trunc(timestamp);
    }
    getTimeStamp() {
        return this._timestamp;
    }
    setTimeStamp(timestamp) {
        this._timestamp = timestamp;
    }
    toDate() {
        return new Date(this._timestamp * 1000);
    }
}
//# sourceMappingURL=Time.js.map