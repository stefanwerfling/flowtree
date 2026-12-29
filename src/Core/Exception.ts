// New: replaces logictree's Exception (flowtree has no logictree dependency)
import {Logger} from './Logger/Logger.js';
import {Utils} from './Utils.js';

/**
 * Exception - base error with code, type, level and sprintf variables (exception API of the PHP original).
 */
export class Exception extends Error {

    // types
    public static readonly ARGUMENT = 'ARGUMENT';
    public static readonly LOGIC = 'LOGIC';
    public static readonly GENERAL = 'GENERAL';
    public static readonly CRITICAL = 'CRITICAL';

    // levels
    public static readonly WARNING = 'WARNING';
    public static readonly ERROR = 'ERROR';
    public static readonly DEBUG = 'DEBUG';
    public static readonly INFORMATION = 'INFORMATION';

    /**
     * Numeric error code (PHP getCode()).
     */
    public code: number;

    /**
     * Reporter (class name), set by trigger().
     */
    protected _reporter: string | null = null;

    /**
     * Error type.
     */
    protected _type: string = Exception.LOGIC;

    /**
     * Error level.
     */
    protected _level: string = Exception.ERROR;

    /**
     * sprintf variables for the message.
     */
    protected _variables: unknown[] = [];

    /**
     * Create a new exception of the called class (PHP: ExceptionFactory::i()).
     * @param {string} message
     * @param {number} code
     * @returns {Exception}
     */
    public static i<T extends Exception>(this: new (message: string, code: number) => T, message: string = '', code: number = 0): T {
        return new this(message, code);
    }

    /**
     * Constructor.
     * @param {string} message
     * @param {number} code
     * @param {ErrorOptions} options e.g. {cause}
     */
    public constructor(message: string = '', code: number = 0, options?: ErrorOptions) {
        super(message, options);
        this.name = new.target.name;
        this.code = code;
    }

    public getCode(): number {
        return this.code;
    }

    public getMessage(): string {
        return this.message;
    }

    public setMessage(message: string): this {
        this.message = message;
        return this;
    }

    /**
     * Add a sprintf variable (%s, %d) used in the message (applied by trigger()).
     * @param {unknown} variable
     * @returns {this}
     */
    public addVariable(variable: unknown): this {
        this._variables.push(variable);
        return this;
    }

    public setType(type: string): this {
        this._type = type;
        return this;
    }

    public getType(): string {
        return this._type;
    }

    public setLevel(level: string): this {
        this._level = level;
        return this;
    }

    public getLevel(): string {
        return this._level;
    }

    public getReporter(): string | null {
        return this._reporter;
    }

    /**
     * Apply the variables to the message, log a warning and throw this exception.
     * @returns {never}
     */
    public trigger(): never {
        this._reporter = this.constructor.name;

        if (this._variables.length > 0) {
            this.message = Utils.vsprintf(this.message, this._variables);
            this._variables = [];
        }

        Logger.getChildLogger('Exception').warning(this.toString());

        // eslint-disable-next-line no-throw-literal -- `this` is an Error subclass
        throw this;
    }

    /**
     * "ClassName: [code]: message".
     * @returns {string}
     */
    public override toString(): string {
        return `${this.constructor.name}: [${this.code}]: ${this.message}`;
    }

}