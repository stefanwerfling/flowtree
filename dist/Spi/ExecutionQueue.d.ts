export type ExecutionJob = {
    processId: string;
    tokenIds?: string[];
    reason: 'start' | 'resume' | 'retry' | 'remote-result' | 'wake' | 'child';
};
export type EnqueueOptions = {
    delayMs?: number;
    priority?: number;
};
export type Consumer = {
    stop(): Promise<void>;
};
export type ExecutionQueue = {
    enqueue(job: ExecutionJob, options?: EnqueueOptions): Promise<void>;
    consume(handler: (job: ExecutionJob) => Promise<void>, options?: {
        concurrency?: number;
    }): Promise<Consumer>;
};
