import { EList } from '../Core/index.js';
import type { Process } from './Process.js';
export declare class ProcessList extends EList<Process> {
    addProcess(process: Process): void;
    removeProcess(process: Process): boolean;
    getProcesses(): Process[];
    getProcessById(id: string): Process | null;
    getActivProcesses(): Process[];
}
