// Ported from PHP: Workflow/WorkflowManager.php
import type {Entry} from './Entry/Entry.js';
import {EntryList} from './Entry/EntryList.js';
import {Process} from './Process/Process.js';
import {ProcessContext} from './Process/ProcessContext.js';
import {ProcessList} from './Process/ProcessList.js';
import {Subprocess} from './Process/Subprocess.js';

/**
 * WorkflowManager - singleton holding the entry list (link resolution), the process list and the active process.
 */
export class WorkflowManager {

    /**
     * Instance.
     */
    protected static _instance: WorkflowManager | null = null;

    /**
     * Entry list.
     */
    protected _list: EntryList = new EntryList();

    /**
     * Active process set by setActivProcess() (used outside of a running Process.execute()).
     */
    protected _activProcess: Process | null = null;

    /**
     * Process list.
     */
    protected _processList: ProcessList = new ProcessList();

    /**
     * Instance (PHP `WorkflowManager::i()`).
     * @returns {WorkflowManager}
     */
    public static getInstance(): WorkflowManager {
        WorkflowManager._instance ??= new WorkflowManager();
        return WorkflowManager._instance;
    }

    /**
     * Replace the instance (null: a fresh one is created on the next getInstance(); tests).
     * @param {WorkflowManager|null} instance
     */
    public static setInstance(instance: WorkflowManager | null): void {
        WorkflowManager._instance = instance;
    }

    /**
     * Global data value of the active process.
     * @param {string} name
     * @returns {unknown}
     */
    public getGlobalData(name: string): unknown {
        return this.getActivProcess()?.getGlobalData().get(name) ?? null;
    }

    public setGlobalData(name: string, value: unknown): void {
        this.getActivProcess()?.getGlobalData().set(name, value);
    }

    /**
     * All global data of the active process.
     * @returns {Record<string, unknown>|null}
     */
    public getGlobalDatas(): Record<string, unknown> | null {
        return this.getActivProcess()?.getGlobalData().getData() ?? null;
    }

    public resetGlobalDatas(): void {
        this.getActivProcess()?.getGlobalData().reset();
    }

    public getEntryList(): EntryList {
        return this._list;
    }

    public setActivProcess(process: Process): void {
        this._activProcess = process;
    }

    /**
     * The process of the running Process.execute() (async-context aware), else the one set by setActivProcess().
     * @returns {Process|null}
     */
    public getActivProcess(): Process | null {
        return ProcessContext.current() ?? this._activProcess;
    }

    /**
     * Run a function with `process` as active process (sync or async; restores the outer one afterwards).
     * @param {Process} process
     * @param {Function} fn
     * @returns {T}
     */
    public runWithActivProcess<T>(process: Process, fn: () => T): T {
        return ProcessContext.run(process, fn);
    }

    /**
     * Create a process for a start entry (not added to the process list).
     * @param {Entry} start
     * @returns {Process}
     */
    public createProcess(start: Entry): Process {
        const process = new Process();

        process.setWorkflowStart(start);

        return process;
    }

    /**
     * Create a sub-process of a process.
     * @param {Entry} start
     * @param {Process} process parent
     * @returns {Subprocess}
     */
    public createSubProcess(start: Entry, process: Process): Subprocess {
        const subprocess = new Subprocess();

        subprocess.setWorkflowStart(start);
        subprocess.setParentProcessId(process.getId());

        return subprocess;
    }

    public getProcessList(): ProcessList {
        return this._processList;
    }

}