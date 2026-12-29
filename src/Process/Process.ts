// Ported from PHP: Workflow/Process/Process.php
import {Logger, Utils} from '../Core/index.js';
import type {Entry} from '../Entry/Entry.js';
import {EntryException} from '../Entry/EntryException.js';
import {EntryExceptionNext} from '../Entry/EntryExceptionNext.js';
import type {EntryParams} from '../Entry/IEntry.js';
import {ProcessContext} from './ProcessContext.js';
import {ProcessGlobalData} from './ProcessGlobalData.js';
import {ProcessInfo} from './ProcessInfo.js';
import {ProcessParamList} from './ProcessParamList.js';

/**
 * Process - one run of a workflow: start entry, current entry (resume point), end entry, params and global data.
 *
 * execute() walks the graph from the current entry (or the start): every entry executes its successor itself;
 * an entry may throw EntryExceptionNext to continue elsewhere. The process is ended once an End entry ran.
 * An entry that stops without continuing leaves the process open; the next execute() resumes at it.
 */
export class Process {

    /**
     * Global data.
     */
    protected _global_data: ProcessGlobalData;

    /**
     * Id.
     */
    protected _id: string;

    /**
     * Params.
     */
    protected _params: ProcessParamList = new ProcessParamList();

    /**
     * Workflow start entry.
     */
    protected _workflow_start: Entry | null = null;

    /**
     * Current workflow entry.
     */
    protected _current_workflow_entry: Entry | null = null;

    /**
     * End workflow entry.
     */
    protected _workflow_end: Entry | null = null;

    /**
     * Process info.
     */
    protected _processinfo: ProcessInfo = new ProcessInfo();

    /**
     * Constructor.
     * @param {string|null} id default a new UUID
     */
    public constructor(id: string | null = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
        this._getLogger().info(`create instance by id: ${this._id}`);
        this._global_data = new ProcessGlobalData(this._params);
    }

    /**
     * Logger "<Class>" -> "Factory".
     * @returns {Logger}
     */
    protected _getLogger(): Logger {
        return Logger.getChildLogger(this.constructor.name);
    }

    public getGlobalData(): ProcessGlobalData {
        return this._global_data;
    }

    public getId(): string {
        return this._id;
    }

    public getParamList(): ProcessParamList {
        return this._params;
    }

    public setWorkflowStart(start: Entry): void {
        this._workflow_start = start;
    }

    public getWorkflowStart(): Entry | null {
        return this._workflow_start;
    }

    public setCurrentWorkflowEntry(entry: Entry): void {
        this._current_workflow_entry = entry;
    }

    public getCurrentWorkflowEntry(): Entry | null {
        return this._current_workflow_entry;
    }

    /**
     * Ended (an End entry ran)?
     * @returns {boolean}
     */
    public isEnd(): boolean {
        return this._workflow_end !== null;
    }

    /**
     * Started but not ended?
     * @returns {boolean}
     */
    public isWorked(): boolean {
        return !this.isEnd() && this._current_workflow_entry !== null && this._current_workflow_entry !== this._workflow_start;
    }

    public setWorkflowEnd(end: Entry): void {
        this._workflow_end = end;
    }

    public getWorkflowEnd(): Entry | null {
        return this._workflow_end;
    }

    public getProcessInfo(): ProcessInfo {
        return this._processinfo;
    }

    /**
     * Params for a run: the given params overlaid with the stored process params.
     * @param {EntryParams} params
     * @returns {EntryParams}
     */
    protected _getRunParams(params: EntryParams): EntryParams {
        const rparams: EntryParams = {...params};

        for (const tparam of this._params.getParams()) {
            rparams[tparam.getName()] = tparam.getValue();
        }

        return rparams;
    }

    /**
     * Entry to run (current or start), null if the process is ended or has nothing to run.
     * @returns {Entry|null|false} false: ended
     */
    protected _getRunEntry(): Entry | null | false {
        this._getLogger().info(`execute cronjob by id: ${this._id}`);

        if (this.isEnd()) {
            this._getLogger().info(`cronjob is end by id: ${this._id}`);
            return false;
        }

        return this.getCurrentWorkflowEntry() ?? this.getWorkflowStart();
    }

    /**
     * Prepare the run inside the active-process context.
     */
    protected _beginRun(): void {
        // reset globals (restored from params.global by the first entry)
        this._global_data.reset();

        this._getLogger().info(`cronjob execute entry by id: ${this._id}`);
    }

    /**
     * Finish the run.
     */
    protected _endRun(): void {
        this._processinfo.setEnd();
        this._getLogger().info(`cronjob execute end by id: ${this._id} cpu-usage: ${this._processinfo.getCpuUsage()}`);
    }

    /**
     * Execute the process synchronously.
     * @param {EntryParams} params
     * @returns {boolean} false if the process was already ended
     * @throws {EntryException} ASYNC_ENTRY when an entry returns a Promise (use executeAsync()); errors of entries
     */
    public execute(params: EntryParams = {}): boolean {
        const start = this._getRunEntry();

        if (start === false) {
            return false;
        }

        if (start === null) {
            return true;
        }

        ProcessContext.run(this, (): void => {
            this._beginRun();

            let workflowEntry: Entry = start;
            let tparams = this._getRunParams(params);

            for (;;) {
                try {
                    const result = workflowEntry.execute(tparams);

                    if (result instanceof Promise) {
                        result.catch((e: unknown): void => {
                            this._getLogger().severe(`async entry failed in sync execute: ${String(e)}`);
                        });

                        EntryException.i(EntryException.ASYNC_ENTRY).addVariable(workflowEntry.getId()).trigger();
                    }

                    break;
                } catch (e) {
                    if (!(e instanceof EntryExceptionNext)) {
                        throw e;
                    }

                    workflowEntry = e.getNextEntry();
                    tparams = e.getParams();
                }
            }
        });

        this._endRun();

        return true;
    }

    /**
     * Execute the process, awaiting async entries (sync entries behave exactly like in execute()).
     * The active process is bound to the async context, so several processes may run concurrently.
     * @param {EntryParams} params
     * @returns {Promise<boolean>} false if the process was already ended
     */
    public async executeAsync(params: EntryParams = {}): Promise<boolean> {
        const start = this._getRunEntry();

        if (start === false) {
            return false;
        }

        if (start === null) {
            return true;
        }

        await ProcessContext.run(this, async(): Promise<void> => {
            this._beginRun();

            let workflowEntry: Entry = start;
            let tparams = this._getRunParams(params);

            for (;;) {
                try {
                    // eslint-disable-next-line no-await-in-loop
                    await workflowEntry.execute(tparams);
                    break;
                } catch (e) {
                    if (!(e instanceof EntryExceptionNext)) {
                        throw e;
                    }

                    workflowEntry = e.getNextEntry();
                    tparams = e.getParams();
                }
            }
        });

        this._endRun();

        return true;
    }

}