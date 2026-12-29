import { EntryInformation } from '../Core/index.js';
export class ProcessInfo extends EntryInformation {
    _tusage;
    _rusage;
    _cpuUsage = null;
    constructor(createrId = null, createDate = null) {
        super(createrId, createDate);
        this._tusage = performance.now() / 1000;
        this._rusage = process.cpuUsage().user;
    }
    getCpuUsage() {
        if (this._cpuUsage !== null) {
            return this._cpuUsage;
        }
        const usage = process.cpuUsage().user - this._rusage;
        const time = ((performance.now() / 1000) - this._tusage) * 1000000;
        return time > 0 ? (usage / time * 100).toFixed(2) : '0.00';
    }
    setEnd() {
        this._cpuUsage = this.getCpuUsage();
    }
}
//# sourceMappingURL=ProcessInfo.js.map