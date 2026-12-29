import { AsyncLocalStorage } from 'node:async_hooks';
import type { Process } from './Process.js';
export declare class ProcessContext {
    protected static _storage: AsyncLocalStorage<Process>;
    static run<T>(process: Process, fn: () => T): T;
    static current(): Process | null;
}
