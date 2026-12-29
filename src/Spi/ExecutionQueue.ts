// New: execution queue SPI (who runs which process next)

/**
 * Job: run a process (some of its tokens).
 */
export type ExecutionJob = {
    processId: string;
    tokenIds?: string[];
    reason: 'start' | 'resume' | 'retry' | 'remote-result' | 'wake' | 'child';
};

/**
 * Options of enqueue().
 */
export type EnqueueOptions = {
    delayMs?: number;

    /**
     * Higher runs first (default 0).
     */
    priority?: number;
};

/**
 * Running consumer.
 */
export type Consumer = {
    stop(): Promise<void>;
};

/**
 * Queue of execution jobs.
 */
export type ExecutionQueue = {
    enqueue(job: ExecutionJob, options?: EnqueueOptions): Promise<void>;
    consume(handler: (job: ExecutionJob) => Promise<void>, options?: {concurrency?: number;}): Promise<Consumer>;
};