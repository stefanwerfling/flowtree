// Ported from PHP: Workflow/Process/Subprocess.php
import {Process} from './Process.js';

/**
 * Subprocess - process started from within another process (WorkflowManager.createSubProcess()).
 */
export class Subprocess extends Process {

    /**
     * Parent process id.
     */
    protected _parentProcessId: string | null = null;

    public setParentProcessId(id: string | null): void {
        this._parentProcessId = id;
    }

    public getParentProcessId(): string | null {
        return this._parentProcessId;
    }

}