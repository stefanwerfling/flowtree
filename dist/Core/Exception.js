import { Logger } from './Logger/Logger.js';
import { Utils } from './Utils.js';
export class Exception extends Error {
    static ARGUMENT = 'ARGUMENT';
    static LOGIC = 'LOGIC';
    static GENERAL = 'GENERAL';
    static CRITICAL = 'CRITICAL';
    static WARNING = 'WARNING';
    static ERROR = 'ERROR';
    static DEBUG = 'DEBUG';
    static INFORMATION = 'INFORMATION';
    code;
    _reporter = null;
    _type = Exception.LOGIC;
    _level = Exception.ERROR;
    _variables = [];
    static i(message = '', code = 0) {
        return new this(message, code);
    }
    constructor(message = '', code = 0, options) {
        super(message, options);
        this.name = new.target.name;
        this.code = code;
    }
    getCode() {
        return this.code;
    }
    getMessage() {
        return this.message;
    }
    setMessage(message) {
        this.message = message;
        return this;
    }
    addVariable(variable) {
        this._variables.push(variable);
        return this;
    }
    setType(type) {
        this._type = type;
        return this;
    }
    getType() {
        return this._type;
    }
    setLevel(level) {
        this._level = level;
        return this;
    }
    getLevel() {
        return this._level;
    }
    getReporter() {
        return this._reporter;
    }
    trigger() {
        this._reporter = this.constructor.name;
        if (this._variables.length > 0) {
            this.message = Utils.vsprintf(this.message, this._variables);
            this._variables = [];
        }
        Logger.getChildLogger('Exception').warning(this.toString());
        throw this;
    }
    toString() {
        return `${this.constructor.name}: [${this.code}]: ${this.message}`;
    }
}
//# sourceMappingURL=Exception.js.map