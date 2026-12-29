export type LoggerRecord = {
    level: number;
    logger: string;
    message: string;
    time: Date;
};
export interface ILoggerHandler {
    publish(record: LoggerRecord): void;
}
