// New: contract of the handler module a WorkerPool worker loads
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import type {CredentialProvider} from '../Spi/CredentialProvider.js';

/**
 * Module loaded by every worker of a WorkerPool (ESM, by URL or path). Exports:
 * - `register(registry)`: register the handlers the workers run (the basic handlers are already registered)
 * - `credentials()` (optional): vault of the workers
 */
export type WorkerPoolModule = {
    register?(registry: EntryHandlerRegistry): void | Promise<void>;
    credentials?(): CredentialProvider;
};

/**
 * Message main -> worker.
 */
export type WorkerPoolRequest = {id: number; request: unknown;};

/**
 * Message worker -> main.
 */
export type WorkerPoolMessage = {ready: true;} | {ready: false; error: string;} | {id: number; result: unknown;};