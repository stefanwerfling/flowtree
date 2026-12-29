// Ported from PHP: Workflow/Process/ProcessInfo.php
import {EntryInformation, type Time} from '../Core/index.js';

/**
 * ProcessInfo - creation info plus CPU usage of a process run (user CPU time / wall time, percent).
 */
export class ProcessInfo extends EntryInformation {

    /**
     * Wall time at creation (seconds, float).
     */
    protected _tusage: number;

    /**
     * User CPU time at creation (microseconds).
     */
    protected _rusage: number;

    /**
     * CPU usage fixed by setEnd().
     */
    protected _cpuUsage: string | null = null;

    /**
     * Constructor.
     * @param {string|null} createrId
     * @param {Time|null} createDate
     */
    public constructor(createrId: string | null = null, createDate: Time | null = null) {
        super(createrId, createDate);

        this._tusage = performance.now() / 1000;
        this._rusage = process.cpuUsage().user;
    }

    /**
     * Current CPU usage, or the one fixed at process end ("%01.2f").
     * @returns {string}
     */
    public getCpuUsage(): string {
        if (this._cpuUsage !== null) {
            return this._cpuUsage;
        }

        const usage = process.cpuUsage().user - this._rusage;
        const time = ((performance.now() / 1000) - this._tusage) * 1000000;

        return time > 0 ? (usage / time * 100).toFixed(2) : '0.00';
    }

    /**
     * Mark the process as ended (fixes the CPU usage).
     */
    public setEnd(): void {
        this._cpuUsage = this.getCpuUsage();
    }

}