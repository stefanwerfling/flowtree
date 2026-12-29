// New: logger output interface — implement it to bridge flowtree logs into another logger (e.g. winston)

/**
 * A log record.
 */
export type LoggerRecord = {
    level: number;
    logger: string;
    message: string;
    time: Date;
};

/**
 * ILoggerHandler - receives the records of a logger.
 */
export interface ILoggerHandler {

    /**
     * Handle a record.
     * @param {LoggerRecord} record
     */
    publish(record: LoggerRecord): void;
}