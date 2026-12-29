import type { Consumer, EnqueueOptions, ExecutionJob, ExecutionQueue } from './ExecutionQueue.js';
type Queued = {
    job: ExecutionJob;
    due: number;
    priority: number;
    seq: number;
};
type ConsumerEntry = {
    handler: (job: ExecutionJob) => Promise<void>;
    concurrency: number;
    active: number;
    stopped: boolean;
};
export declare class MemoryExecutionQueue implements ExecutionQueue {
    protected _jobs: Queued[];
    protected _consumers: ConsumerEntry[];
    protected _seq: number;
    protected _timer: ReturnType<typeof setTimeout> | null;
    protected _idle: (() => void)[];
    protected _onError: (error: unknown, job: ExecutionJob) => void;
    constructor(onError?: (error: unknown, job: ExecutionJob) => void);
    size(): number;
    enqueue(job: ExecutionJob, options?: EnqueueOptions): Promise<void>;
    consume(handler: (job: ExecutionJob) => Promise<void>, options?: {
        concurrency?: number;
    }): Promise<Consumer>;
    idle(): Promise<void>;
    protected _kick(): void;
    protected _take(now: number): Queued | null;
    protected _schedule(now: number): void;
    protected _isIdle(): boolean;
}
export {};
