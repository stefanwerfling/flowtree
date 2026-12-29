// Ported from PHP: Workflow/Process/ProcessList.php
import {EList} from '../Core/index.js';
import type {Process} from './Process.js';

/**
 * ProcessList
 */
export class ProcessList extends EList<Process> {

    public addProcess(process: Process): void {
        this._storage.addElement(process);
    }

    /**
     * Remove a process (new).
     * @param {Process} process
     * @returns {boolean}
     */
    public removeProcess(process: Process): boolean {
        return this._storage.removeElement(process);
    }

    public getProcesses(): Process[] {
        return this._storage.getElements();
    }

    public getProcessById(id: string): Process | null {
        return this.getProcesses().find((process: Process): boolean => process.getId() === id) ?? null;
    }

    /**
     * Processes not ended yet.
     * @returns {Process[]}
     */
    public getActivProcesses(): Process[] {
        return this.getProcesses().filter((process: Process): boolean => !process.isEnd());
    }

}