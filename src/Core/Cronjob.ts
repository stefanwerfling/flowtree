// New: replaces logictree's Cronjob base (flowtree has no logictree dependency)
import {Logger} from './Logger/Logger.js';
import {Time} from './Time.js';
import {Utils} from './Utils.js';

/**
 * Cronjob - base job; subclasses override exec(). A scheduler calls exec() when isDue() is true.
 */
export class Cronjob {

    protected _id: string;
    protected _activ: boolean = false;
    protected _nextRunDate: Time | null = null;
    protected _priority: number = 0;

    /**
     * Constructor.
     * @param {string|null} id default a new UUID
     */
    public constructor(id: string | null = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
    }

    /**
     * Logger "<Class>".
     * @returns {Logger}
     */
    protected _getLogger(): Logger {
        return Logger.getChildLogger(this.constructor.name);
    }

    public getId(): string {
        return this._id;
    }

    public getNextRunDate(): Time | null {
        return this._nextRunDate;
    }

    public setNextRunDate(date: Time | null): void {
        this._nextRunDate = date;
    }

    /**
     * Is the job due (no next run date or reached)?
     * @param {number} now Unix seconds
     * @returns {boolean}
     */
    public isDue(now: number = Time.time()): boolean {
        return this._nextRunDate === null || this._nextRunDate.getTimeStamp() <= now;
    }

    public isActiv(): boolean {
        return this._activ;
    }

    public setActiv(activ: boolean = true): void {
        this._activ = activ;
    }

    public getPriority(): number {
        return this._priority;
    }

    public setPriority(priority: number): void {
        this._priority = Math.trunc(priority);
    }

    /**
     * Execute the job and update the next run date.
     * @returns {boolean}
     */
    public exec(): boolean {
        this._getLogger().info(`exec cronjob by id: ${this.getId()}`);
        this._updateNextRunDate();

        return true;
    }

    /**
     * Update the next run date (override).
     */
    protected _updateNextRunDate(): void {
        // no schedule by default
    }

}