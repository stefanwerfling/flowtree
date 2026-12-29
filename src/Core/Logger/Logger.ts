// New: replaces logictree's Logger (flowtree has no logictree dependency)
import type {ILoggerHandler, LoggerRecord} from './ILoggerHandler.js';
import {LoggerHandlerConsole} from './LoggerHandlerConsole.js';
import {LoggerLevel} from './LoggerLevel.js';

/**
 * Logger - hierarchical named logger: a record goes to the own handlers, then to the parent logger.
 * The root logger (Logger.ROOT) has a LoggerHandlerConsole (WARNING and above); replace it with
 * Logger.getLogger().setHandlers([...]) to route flowtree logs elsewhere.
 */
export class Logger {

    /**
     * Name of the root logger.
     */
    public static readonly ROOT = 'flowtree';

    /**
     * Logger instances by name.
     */
    protected static _instances: Map<string, Logger> = new Map();

    /**
     * Name.
     */
    protected _name: string;

    /**
     * Parent logger.
     */
    protected _parent: Logger | null = null;

    /**
     * Handlers.
     */
    protected _handlers: ILoggerHandler[] = [];

    /**
     * Threshold level (records below are dropped).
     */
    protected _level: number = LoggerLevel.FINEST;

    /**
     * Return (create) a named logger; '' returns the root logger. New loggers get the root as parent.
     * @param {string} name
     * @returns {Logger}
     */
    public static getLogger(name: string = ''): Logger {
        const lname = name === '' ? Logger.ROOT : name;
        let logger = Logger._instances.get(lname);

        if (logger === undefined) {
            logger = new Logger(lname);

            if (lname === Logger.ROOT) {
                logger._handlers.push(new LoggerHandlerConsole());
            } else {
                logger._parent = Logger.getLogger();
            }

            Logger._instances.set(lname, logger);
        }

        return logger;
    }

    /**
     * Return a logger with the given parent logger.
     * @param {string} name
     * @param {string} parentName default the root logger
     * @returns {Logger}
     */
    public static getChildLogger(name: string, parentName: string = Logger.ROOT): Logger {
        const logger = Logger.getLogger(name);

        if (logger._name !== Logger.ROOT && logger._name !== parentName) {
            logger._parent = Logger.getLogger(parentName);
        }

        return logger;
    }

    /**
     * Constructor (use Logger.getLogger()).
     * @param {string} name
     */
    protected constructor(name: string) {
        this._name = name;
    }

    public getName(): string {
        return this._name;
    }

    public getParent(): Logger | null {
        return this._parent;
    }

    public setParent(parent: Logger | null): void {
        this._parent = parent;
    }

    public getHandlers(): readonly ILoggerHandler[] {
        return this._handlers;
    }

    public setHandlers(handlers: ILoggerHandler[]): void {
        this._handlers = [...handlers];
    }

    public addHandler(handler: ILoggerHandler): void {
        this._handlers.push(handler);
    }

    public setLevel(level: number): void {
        this._level = level;
    }

    public getLevel(): number {
        return this._level;
    }

    /**
     * Is a level logged by this logger?
     * @param {number} level
     * @returns {boolean}
     */
    public isLoggable(level: number): boolean {
        return this._level !== LoggerLevel.OFF && level >= this._level;
    }

    /**
     * Log a message.
     * @param {number} level
     * @param {string} message
     */
    public log(level: number, message: string): void {
        if (!this.isLoggable(level)) {
            return;
        }

        this._publish({level: level, logger: this._name, message: message, time: new Date()});
    }

    /**
     * Publish a record to the own handlers and the parents.
     * @param {LoggerRecord} record
     */
    protected _publish(record: LoggerRecord): void {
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

    public severe(message: string): void {
        this.log(LoggerLevel.SEVERE, message);
    }

    public warning(message: string): void {
        this.log(LoggerLevel.WARNING, message);
    }

    public info(message: string): void {
        this.log(LoggerLevel.INFO, message);
    }

    public config(message: string): void {
        this.log(LoggerLevel.CONFIG, message);
    }

    public fine(message: string): void {
        this.log(LoggerLevel.FINE, message);
    }

}