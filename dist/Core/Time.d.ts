export declare class Time {
    protected _timestamp: number;
    static time(): number;
    constructor(timestamp?: number | null);
    getTimeStamp(): number;
    setTimeStamp(timestamp: number): void;
    toDate(): Date;
}
