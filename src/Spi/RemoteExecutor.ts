// New: remote execution SPI (steps on other nodes)
import type {RemoteStepRequest, RemoteStepResult} from '../Schemas/index.js';
import type {CredentialAccess} from './CredentialProvider.js';

/**
 * Options of RemoteExecutor.call() (in-process executors such as WorkerPool; HTTP executors may ignore them).
 */
export type RemoteCallOptions = {

    /**
     * Aborts the step on the executing side (ctx.signal there), the answer is an AbortError.
     */
    signal?: AbortSignal;

    /**
     * Credentials of the calling step: the executing side asks back by slot name, values never leave the process.
     */
    credentials?: CredentialAccess;
};

/**
 * Executes steps on other nodes. At least one of call / execute:
 * - call: request/response (worker pool, HTTP). run() awaits it like an async handler, nothing is stopped.
 * - execute: fire and forget (queue, WS). The token stops with reason remote; the answer arrives later via
 *   WorkflowRuntime.complete() (or ProcessEngine.complete()). Used by runSync() and when call is missing.
 */
export type RemoteExecutor = {
    call?(node: string, request: RemoteStepRequest, options?: RemoteCallOptions): Promise<RemoteStepResult>;
    execute?(node: string, request: RemoteStepRequest): Promise<void>;
    cancel?(node: string, request: string): Promise<void>;
};