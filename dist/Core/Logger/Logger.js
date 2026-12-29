import { LoggerHandlerConsole } from './LoggerHandlerConsole.js';
import { LoggerLevel } from './LoggerLevel.js';
export class Logger {
    static ROOT = 'flowtree';
    static _instances = new Map();
    _name;
    _parent = null;
    _handlers = [];
    _level = LoggerLevel.FINEST;
    static getLogger(name = '') {
        const lname = name === '' ? Logger.ROOT : name;
        let logger = Logger._instances.get(lname);
        if (logger === undefined) {
            logger = new Logger(lname);
            if (lname === Logger.ROOT) {
                logger._handlers.push(new LoggerHandlerConsole());
            }
            else {
                logger._parent = Logger.getLogger();
            }
            Logger._instances.set(lname, logger);
        }
        return logger;
    }
    static getChildLogger(name, parentName = Logger.ROOT) {
        const logger = Logger.getLogger(name);
        if (logger._name !== Logger.ROOT && logger._name !== parentName) {
            logger._parent = Logger.getLogger(parentName);
        }
        return logger;
    }
    constructor(name) {
        this._name = name;
    }
    getName() {
        return this._name;
    }
    getParent() {
        return this._parent;
    }
    setParent(parent) {
        this._parent = parent;
    }
    getHandlers() {
        return this._handlers;
    }
    setHandlers(handlers) {
        this._handlers = [...handlers];
    }
    addHandler(handler) {
        this._handlers.push(handler);
    }
    setLevel(level) {
        this._level = level;
    }
    getLevel() {
        return this._level;
    }
    isLoggable(level) {
        return this._level !== LoggerLevel.OFF && level >= this._level;
    }
    log(level, message) {
        if (!this.isLoggable(level)) {
            return;
        }
        this._publish({ level: level, logger: this._name, message: message, time: new Date() });
    }
    _publish(record) {
        for (const handler of this._handlers) {
            handler.publish(record);
        }
        let parent = this._parent;
        while (parent !== null) {
            for (const handler of parent._handlers) {
                handler.publish(record);
            }
            parent = parent._parent;
        }
    }
    severe(message) {
        this.log(LoggerLevel.SEVERE, message);
    }
    warning(message) {
        this.log(LoggerLevel.WARNING, message);
    }
    info(message) {
        this.log(LoggerLevel.INFO, message);
    }
    config(message) {
        this.log(LoggerLevel.CONFIG, message);
    }
    fine(message) {
        this.log(LoggerLevel.FINE, message);
    }
}
//# sourceMappingURL=Logger.js.map