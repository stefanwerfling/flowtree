import type { Entry } from './Entry/Entry.js';
import { EntryList } from './Entry/EntryList.js';
import { Process } from './Process/Process.js';
import { ProcessList } from './Process/ProcessList.js';
import { Subprocess } from './Process/Subprocess.js';
export declare class WorkflowManager {
    protected static _instance: WorkflowManager | null;
    protected _list: EntryList;
    protected _activProcess: Process | null;
    protected _processList: ProcessList;
    static getInstance(): WorkflowManager;
    static setInstance(instance: WorkflowManager | null): void;
    getGlobalData(name: string): unknown;
    setGlobalData(name: string, value: unknown): void;
    getGlobalDatas(): Record<string, unknown> | null;
    resetGlobalDatas(): void;
    getEntryList(): EntryList;
    setActivProcess(process: Process): void;
    getActivProcess(): Process | null;
    runWithActivProcess<T>(process: Process, fn: () => T): T;
    createProcess(start: Entry): Process;
    createSubProcess(start: Entry, process: Process): Subprocess;
    getProcessList(): ProcessList;
}
