// New: in-memory execution queue
import type {Consumer, EnqueueOptions, ExecutionJob, ExecutionQueue} from './ExecutionQueue.js';

/**
 * Queued job.
 */
type Queued = {job: ExecutionJob; due: number; priority: number; seq: number;};

/**
 * Registered consumer.
 */
type ConsumerEntry = {
    handler: (job: ExecutionJob) => Promise<void>;
    concurrency: number;
    active: number;
    stopped: boolean;
};

/**
 * MemoryExecutionQueue - jobs in memory, delayed jobs via timers, priority then FIFO.
 * Handler errors are passed to onError (default: ignored, the job is dropped).
 */
export class MemoryExecutionQueue implements ExecutionQueue {

    protected _jobs: Queued[] = [];

    protected _consumers: ConsumerEntry[] = [];

    protected _seq: number = 0;

    protected _timer: ReturnType<typeof setTimeout> | null = null;

    protected _idle: (() => void)[] = [];

    protected _onError: (error: unknown, job: ExecutionJob) => void;

    /**
     * Constructor.
     * @param {Function} onError
     */
    public constructor(onError: (error: unknown, job: ExecutionJob) => void = (): void => undefined) {
        this._onError = onError;
    }

    /**
     * Queued jobs (also delayed ones).
     * @returns {number}
     */
    public size(): number {
        return this._jobs.length;
    }

    public async enqueue(job: ExecutionJob, options: EnqueueOptions = {}): Promise<void> {
        this._jobs.push({job: job, due: Date.now() + (options.delayMs ?? 0), priority: options.priority ?? 0, seq: ++this._seq});
        this._kick();
    }

    public async consume(handler: (job: ExecutionJob) => Promise<void>, options: {concurrency?: number;} = {}): Promise<Consumer> {
        const entry: ConsumerEntry = {handler: handler, concurrency: options.concurrency ?? 1, active: 0, stopped: false};

        this._consumers.push(entry);
        this._kick();

        return {
            stop: async(): Promise<void> => {
                entry.stopped = true;
                this._consumers = this._consumers.filter((c: ConsumerEntry): boolean => c !== entry);
            }
        };
    }

    /**
     * Resolves when no job is due and none is running (delayed jobs are not waited for).
     * @returns {Promise<void>}
     */
    public async idle(): Promise<void> {
        if (this._isIdle()) {
            return;
        }

        await new Promise<void>((resolve: () => void): void => {
            this._idle.push(resolve);
        });
    }

    /**
     * Hand due jobs to free consumers.
     */
    protected _kick(): void {
        const now = Date.now();

        for (const consumer of this._consumers) {
            while (!consumer.stopped && consumer.active < consumer.concurrency) {
                const next = this._take(now);

                if (next === null) {
                    break;
                }

                consumer.active++;
                consumer.handler(next.job)
                .catch((e: unknown): void => this._onError(e, next.job))
                .finally((): void => {
                    consumer.active--;
                    this._kick();
                });
            }
        }

        this._schedule(now);

        if (this._isIdle()) {
            const waiting = this._idle;

            this._idle = [];

            for (const resolve of waiting) {
                resolve();
            }
        }
    }

    /**
     * Take the next due job.
     * @param {number} now
     * @returns {Queued|null}
     */
    protected _take(now: number): Queued | null {
        let best = -1;

        this._jobs.forEach((q: Queued, i: number): void => {
            if (q.due > now) {
                return;
            }

            const b = this._jobs[best] as Queued | undefined;

            if (b === undefined || q.priority > b.priority || (q.priority === b.priority && q.seq < b.seq)) {
                best = i;
            }
        });

        return best < 0 ? null : this._jobs.splice(best, 1)[0];
    }

    /**
     * Timer for the next delayed job.
     * @param {number} now
     */
    protected _schedule(now: number): void {
        if (this._timer !== null) {
            clearTimeout(this._timer);
            this._timer = null;
        }

        if (this._jobs.length === 0 || this._consumers.length === 0) {
            return;
        }

        const due = Math.min(...this._jobs.map((q: Queued): number => q.due));

        if (due > now) {
            this._timer = setTimeout((): void => {
                this._timer = null;
                this._kick();
            }, due - now);
            this._timer.unref?.();
        }
    }

    /**
     * No due job and no running job.
     * @returns {boolean}
     */
    protected _isIdle(): boolean {
        const now = Date.now();

        return this._consumers.every((c: ConsumerEntry): boolean => c.active === 0) &&
            (this._consumers.length === 0 || this._jobs.every((q: Queued): boolean => q.due > now));
    }

}