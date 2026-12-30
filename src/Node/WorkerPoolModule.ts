// New: contract of the handler module a WorkerPool worker loads
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import type {CredentialProvider} from '../Spi/CredentialProvider.js';

/**
 * Module loaded by every worker of a WorkerPool (ESM, by URL or path). Exports:
 * - `register(registry, data)`: register the handlers the workers run (the basic handlers are already registered),
 *   data = WorkerPoolOptions.data (structured clone)
 * - `credentials()` (optional): vault of the workers; without it credentials are asked back from the caller
 *   (RemoteCallOptions.credentials of call())
 */
export type WorkerPoolModule = {
    register?(registry: EntryHandlerRegistry, data: unknown): void | Promise<void>;
    credentials?(): CredentialProvider;
};

/**
 * Message main -> worker: a step, a cancel, the answer to a credential question.
 */
export type WorkerPoolRequest =
    {id: number; request: unknown;} |
    {cancel: number;} |
    {credential: number; value: unknown;} |
    {credential: number; error: string;};

/**
 * Message worker -> main: ready, a step result, a credential question (slot name of step id).
 */
export type WorkerPoolMessage =
    {ready: true;} |
    {ready: false; error: string;} |
    {id: number; result: unknown;} |
    {credential: number; id: number; name: string;};