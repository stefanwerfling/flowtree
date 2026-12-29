import type { ILoggerHandler, LoggerRecord } from './ILoggerHandler.js';
export declare class Logger {
    static readonly ROOT = "flowtree";
    protected static _instances: Map<string, Logger>;
    protected _name: string;
    protected _parent: Logger | null;
    protected _handlers: ILoggerHandler[];
    protected _level: number;
    static getLogger(name?: string): Logger;
    static getChildLogger(name: string, parentName?: string): Logger;
    protected constructor(name: string);
    getName(): string;
    getParent(): Logger | null;
    setParent(parent: Logger | null): void;
    getHandlers(): readonly ILoggerHandler[];
    setHandlers(handlers: ILoggerHandler[]): void;
    addHandler(handler: ILoggerHandler): void;
    setLevel(level: number): void;
    getLevel(): number;
    isLoggable(level: number): boolean;
    log(level: number, message: string): void;
    protected _publish(record: LoggerRecord): void;
    severe(message: string): void;
    warning(message: string): void;
    info(message: string): void;
    config(message: string): void;
    fine(message: string): void;
}
