// Ported from PHP: Workflow/Process/ProcessGlobalData.php
import {ProcessParamList} from './ProcessParamList.js';

/**
 * ProcessGlobalData - temp memory of a process run (execute count, work times, user data).
 * Reset at every Process.execute(); restored from params.global (see Entry._loadGlobalData()).
 */
export class ProcessGlobalData {

    public static readonly PARAM_GLOBAL = 'global';

    public static readonly VAR_TIME_WORK = 'time_work';
    public static readonly VAR_TIME_WORK_BEGIN = 'time_work_begin';
    public static readonly VAR_TIME_WORK_END = 'time_work_end';
    public static readonly VAR_ENTRY_EXECUTE_COUNT = 'entry_execute_count';
    public static readonly VAR_ENTRY_EXECUTE_MAX = 'entry_execute_max';
    public static readonly VAR_SET_CP_TO_PARAM = 'set_current_process_to_param';
    public static readonly VAR_CP = 'current_process';

    /**
     * Default max entry executions per run.
     */
    public static readonly VALUE_ENTRY_EXECUTE_MAX = 250;

    /**
     * Data.
     */
    protected _data: Record<string, unknown> = {};

    /**
     * Constructor.
     * @param {Record<string, unknown>|ProcessParamList|null} data object or a param list (its "global" param)
     */
    public constructor(data: Record<string, unknown> | ProcessParamList | null = null) {
        if (data === null) {
            return;
        }

        if (data instanceof ProcessParamList) {
            const value = data.getParam(ProcessGlobalData.PARAM_GLOBAL)?.getValue();

            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                this._data = {...value};
            }
        } else {
            this._data = {...data};
        }
    }

    public getData(): Record<string, unknown> {
        return this._data;
    }

    public set(key: string, value: unknown): void {
        this._data[key] = value;
    }

    /**
     * Value or null (also for undefined/null values, like PHP isset()).
     * @param {string} key
     * @returns {unknown}
     */
    public get(key: string): unknown {
        return this._data[key] ?? null;
    }

    public reset(): void {
        this._data = {};
    }

    /**
     * Numeric value, 0 if not set.
     * @param {string} key
     * @returns {number}
     */
    protected _getNumber(key: string): number {
        const value = Number(this.get(key) ?? 0);

        return Number.isFinite(value) ? value : 0;
    }

    public setTimeWorkBegin(value: number): void {
        this.set(ProcessGlobalData.VAR_TIME_WORK_BEGIN, value);
    }

    public getTimeWorkBegin(): number | null {
        const value = this.get(ProcessGlobalData.VAR_TIME_WORK_BEGIN);

        return value === null ? null : Number(value);
    }

    public setEntryExecuteCount(value: number): void {
        this.set(ProcessGlobalData.VAR_ENTRY_EXECUTE_COUNT, value);
    }

    public getEntryExecuteCount(): number {
        return this._getNumber(ProcessGlobalData.VAR_ENTRY_EXECUTE_COUNT);
    }

    /**
     * Max entry executions per run (VAR_ENTRY_EXECUTE_MAX, default VALUE_ENTRY_EXECUTE_MAX).
     * @param {number} value
     */
    public setEntryExecuteMax(value: number): void {
        this.set(ProcessGlobalData.VAR_ENTRY_EXECUTE_MAX, value);
    }

    public getEntryExecuteMax(): number {
        const value = this.get(ProcessGlobalData.VAR_ENTRY_EXECUTE_MAX);

        return value === null ? ProcessGlobalData.VALUE_ENTRY_EXECUTE_MAX : Number(value);
    }

    public getTimeWork(): number {
        return this._getNumber(ProcessGlobalData.VAR_TIME_WORK);
    }

    public setTimeWork(value: number): void {
        this.set(ProcessGlobalData.VAR_TIME_WORK, value);
    }

    public setTimeWorkEnd(value: number): void {
        this.set(ProcessGlobalData.VAR_TIME_WORK_END, value);
    }

    public getTimeWorkEnd(): number | null {
        const value = this.get(ProcessGlobalData.VAR_TIME_WORK_END);

        return value === null ? null : Number(value);
    }

    public getSetCpToParam(): unknown {
        return this.get(ProcessGlobalData.VAR_SET_CP_TO_PARAM);
    }

    public setSetCpToParam(value: unknown): void {
        this.set(ProcessGlobalData.VAR_SET_CP_TO_PARAM, value);
    }

    public getCp(): Record<string, unknown> | null {
        const value = this.get(ProcessGlobalData.VAR_CP);

        return typeof value === 'object' && value !== null ? value as Record<string, unknown> : null;
    }

    public setCp(value: Record<string, unknown>): void {
        this.set(ProcessGlobalData.VAR_CP, value);
    }

}