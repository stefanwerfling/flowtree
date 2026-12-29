// New: replaces the parts of logictree's Time used by flowtree (flowtree has no logictree dependency)

/**
 * Time - a point in time as Unix timestamp (seconds).
 */
export class Time {

    /**
     * Unix timestamp (seconds).
     */
    protected _timestamp: number;

    /**
     * Current Unix timestamp in seconds (PHP time()).
     * @returns {number}
     */
    public static time(): number {
        return Math.floor(Date.now() / 1000);
    }

    /**
     * Constructor. Like in the PHP original, null or 0 means now.
     * @param {number|null} timestamp Unix seconds
     */
    public constructor(timestamp: number | null = null) {
        this._timestamp = timestamp === null || timestamp === 0 ? Time.time() : Math.trunc(timestamp);
    }

    public getTimeStamp(): number {
        return this._timestamp;
    }

    public setTimeStamp(timestamp: number): void {
        this._timestamp = timestamp;
    }

    /**
     * As Date.
     * @returns {Date}
     */
    public toDate(): Date {
        return new Date(this._timestamp * 1000);
    }

}