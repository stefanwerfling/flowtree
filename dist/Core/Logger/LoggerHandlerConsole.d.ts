import type { ILoggerHandler, LoggerRecord } from './ILoggerHandler.js';
export declare class LoggerHandlerConsole implements ILoggerHandler {
    protected _minLevel: number;
    constructor(minLevel?: number);
    setMinLevel(minLevel: number): void;
    getMinLevel(): number;
    publish(record: LoggerRecord): void;
}
