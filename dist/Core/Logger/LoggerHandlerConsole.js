import { LoggerLevel } from './LoggerLevel.js';
export class LoggerHandlerConsole {
    _minLevel;
    constructor(minLevel = LoggerLevel.WARNING) {
        this._minLevel = minLevel;
    }
    setMinLevel(minLevel) {
        this._minLevel = minLevel;
    }
    getMinLevel() {
        return this._minLevel;
    }
    publish(record) {
        if (record.level < this._minLevel) {
            return;
        }
        const line = `${record.time.toISOString()} [${LoggerLevel.getName(record.level)}] ${record.logger}: ${record.message}`;
        if (record.level >= LoggerLevel.WARNING) {
            console.error(line);
        }
        else {
            console.log(line);
        }
    }
}
//# sourceMappingURL=LoggerHandlerConsole.js.map