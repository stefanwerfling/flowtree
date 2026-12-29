import { EntryInformation, type Time } from '../Core/index.js';
export declare class ProcessInfo extends EntryInformation {
    protected _tusage: number;
    protected _rusage: number;
    protected _cpuUsage: string | null;
    constructor(createrId?: string | null, createDate?: Time | null);
    getCpuUsage(): string;
    setEnd(): void;
}
