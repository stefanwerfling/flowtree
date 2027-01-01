import { Logger } from '../Core/Logger/Logger.js';
import { type ProcessState, type WorkflowDefinition } from '../Schemas/index.js';
import type { Consumer, ExecutionJob, ExecutionQueue } from '../Spi/ExecutionQueue.js';
import type { Lease, ProcessFilter, ProcessStore } from '../Spi/ProcessStore.js';
import type { AdoptReport, CreateOptions, RunOptions, RuntimeOptions } from '../Runtime/RuntimeOptions.js';
import type { CompiledWorkflow } from '../Runtime/CompiledWorkflow.js';
import type { Params } from '../Runtime/Params.js';
import { WorkflowRuntime } from '../Runtime/WorkflowRuntime.js';
import { ProcessTriggers } from './ProcessTriggers.js';
export type ProcessEngineOptions = {
    store: ProcessStore;
    queue: ExecutionQueue;
    runtime?: Omit<RuntimeOptions, 'onSpawn' | 'persistentChildren'>;
    run?: RunOptions;
    leaseMs?: number;
    retryDelayMs?: number;
    logger?: Logger;
};
export declare class ProcessEngine {
    readonly runtime: WorkflowRuntime;
    readonly triggers: ProcessTriggers;
    protected _options: ProcessEngineOptions;
    protected _store: ProcessStore;
    protected _queue: ExecutionQueue;
    protected _logger: Logger;
    protected _spawned: Map<string, ProcessState[]>;
    constructor(options: ProcessEngineOptions);
    deploy(definition: WorkflowDefinition): Promise<CompiledWorkflow>;
    start(workflowId: string, options?: CreateOptions): Promise<ProcessState>;
    get(id: string): Promise<ProcessState | null>;
    resume(processId: string, event: string, data?: Params, tokenId?: string): Promise<number>;
    retry(processId: string, tokenId?: string): Promise<number>;
    moveTo(processId: string, tokenId: string, entryId: string): Promise<void>;
    cancel(processId: string, tokenId?: string): Promise<void>;
    adopt(processId: string, version: number, mapping?: Record<string, string>, check?: boolean): Promise<AdoptReport>;
    complete(result: unknown): Promise<boolean>;
    tick(now?: number, filter?: ProcessFilter): Promise<number>;
    listen(options?: {
        concurrency?: number;
    }): Promise<Consumer>;
    runJob(job: ExecutionJob): Promise<ProcessState | null>;
    protected _mutate<T>(processId: string, change: (state: ProcessState) => T): Promise<T>;
    protected _lease(processId: string): Promise<Lease>;
    protected _storeChildren(state: ProcessState): Promise<void>;
    protected _notifyParent(state: ProcessState | null): Promise<void>;
    protected _ensureLoaded(id: string, version?: number): Promise<void>;
    protected static _sleep(ms: number): Promise<void>;
}
