// New: async-context aware "active process" (the PHP original kept it in a WorkflowManager field)
import {AsyncLocalStorage} from 'node:async_hooks';
import type {Process} from './Process.js';

/**
 * ProcessContext - binds the running process to the (async) call context of Process.execute()/executeAsync(),
 * so nested sub-processes restore their parent and concurrent async processes stay isolated.
 */
export class ProcessContext {

    /**
     * Storage.
     */
    protected static _storage: AsyncLocalStorage<Process> = new AsyncLocalStorage<Process>();

    /**
     * Run fn with process as the current process (restores the outer one afterwards).
     * @param {Process} process
     * @param {Function} fn
     * @returns {T}
     */
    public static run<T>(process: Process, fn: () => T): T {
        return ProcessContext._storage.run(process, fn);
    }

    /**
     * Process of the running execute(), null outside.
     * @returns {Process|null}
     */
    public static current(): Process | null {
        return ProcessContext._storage.getStore() ?? null;
    }

}