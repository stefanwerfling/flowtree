// New: replaces logictree's LoggerHandlerConsole (flowtree has no logictree dependency)
import type {ILoggerHandler, LoggerRecord} from './ILoggerHandler.js';
import {LoggerLevel} from './LoggerLevel.js';

/**
 * LoggerHandlerConsole - writes records >= minLevel to the console (WARNING and above to stderr).
 */
export class LoggerHandlerConsole implements ILoggerHandler {

    /**
     * Minimum level.
     */
    protected _minLevel: number;

    /**
     * Constructor.
     * @param {number} minLevel default WARNING
     */
    public constructor(minLevel: number = LoggerLevel.WARNING) {
        this._minLevel = minLevel;
    }

    public setMinLevel(minLevel: number): void {
        this._minLevel = minLevel;
    }

    public getMinLevel(): number {
        return this._minLevel;
    }

    public publish(record: LoggerRecord): void {
        if (record.level < this._minLevel) {
            return;
        }

        const line = `${record.time.toISOString()} [${LoggerLevel.getName(record.level)}] ${record.logger}: ${record.message}`;

        if (record.level >= LoggerLevel.WARNING) {
            console.error(line);
        } else {
            console.log(line);
        }
    }

}