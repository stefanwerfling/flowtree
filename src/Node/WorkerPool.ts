// New: worker thread pool as RemoteExecutor (CPU-heavy steps off the main thread)
import {availableParallelism} from 'node:os';
import {type ResourceLimits, Worker} from 'node:worker_threads';
import type {RemoteStepRequest, RemoteStepResult} from '../Schemas/index.js';
import type {CredentialAccess} from '../Spi/CredentialProvider.js';
import type {NodeInfo} from '../Spi/ExecutionRouter.js';
import type {RemoteCallOptions, RemoteExecutor} from '../Spi/RemoteExecutor.js';
import type {WorkerPoolMessage, WorkerPoolRequest} from './WorkerPoolModule.js';

/**
 * Options of WorkerPool.
 */
export type WorkerPoolOptions = {

    /**
     * Handler module (WorkerPoolModule), absolute path or URL.
     */
    module: string | URL;

    /**
     * Workers, default availableParallelism() - 1 (at least 1).
     */
    size?: number;

    /**
     * Node id the router uses for this pool, default "workers".
     */
    node?: string;

    /**
     * Passed to register(registry, data) of the module in every worker (structured clone).
     */
    data?: unknown;

    /**
     * Limits of each worker (heap etc.): a worker over its limit dies, its steps fail, it is replaced.
     */
    resourceLimits?: ResourceLimits;
};

/**
 * Pending call.
 */
type Pending = {resolve: (r: RemoteStepResult) => void; reject: (e: unknown) => void; credentials?: CredentialAccess;};

/**
 * Worker with its pending calls.
 */
type Slot = {worker: Worker; pending: Map<number, Pending>;};

/**
 * WorkerPool - runs steps in worker threads. It is a RemoteExecutor (call()): route steps to `pool.node`
 * (e.g. PlacementRouter with pool.info() in the node directory, or a router by type) and pass the pool as
 * RuntimeOptions.remote. Steps get the reduced remote context (read-only global, no subprocess()).
 * A crashed worker fails its pending steps (error, retry settings apply) and is replaced.
 * call() options: signal aborts the step in its worker; credentials answer the credential questions of the
 * worker (values are revealed only inside this process, on demand).
 */
export class WorkerPool implements RemoteExecutor {

    public readonly node: string;

    protected _module: string;

    protected _size: number;

    protected _data: unknown;

    protected _limits: ResourceLimits | undefined;

    protected _slots: Slot[] = [];

    protected _seq: number = 0;

    protected _closed: boolean = false;

    /**
     * Constructor.
     * @param {WorkerPoolOptions} options
     */
    public constructor(options: WorkerPoolOptions) {
        this.node = options.node ?? 'workers';
        this._module = options.module instanceof URL ? options.module.href : options.module;
        this._size = Math.max(1, options.size ?? availableParallelism() - 1);
        this._data = options.data;
        this._limits = options.resourceLimits;
    }

    /**
     * Start the workers (resolves when all loaded the handler module).
     * @returns {Promise<void>}
     */
    public async start(): Promise<void> {
        const missing = this._size - this._slots.length;

        await Promise.all(Array.from({length: missing}, async(): Promise<void> => {
            this._slots.push(await this._spawn());
        }));
    }

    /**
     * Run a step in the least busy worker.
     * @param {string} _node
     * @param {RemoteStepRequest} request
     * @param {RemoteCallOptions} options signal / credentials of the calling step
     * @returns {Promise<RemoteStepResult>}
     */
    public async call(_node: string, request: RemoteStepRequest, options: RemoteCallOptions = {}): Promise<RemoteStepResult> {
        if (this._closed) {
            throw new Error('WorkerPool is closed');
        }

        if (this._slots.length === 0) {
            await this.start();
        }

        let slot = this._slots[0];

        for (const s of this._slots) {
            if (s.pending.size < slot.pending.size) {
                slot = s;
            }
        }

        const id = ++this._seq;
        const {signal} = options;
        const post = (message: WorkerPoolRequest): void => slot.worker.postMessage(message);
        const onAbort = (): void => post({cancel: id});

        try {
            return await new Promise<RemoteStepResult>((resolve: (r: RemoteStepResult) => void, reject: (e: unknown) => void): void => {
                const pending: Pending = {resolve: resolve, reject: reject};

                if (options.credentials !== undefined) {
                    pending.credentials = options.credentials;
                }

                slot.pending.set(id, pending);
                post({id: id, request: request});

                if (signal?.aborted === true) {
                    onAbort();
                } else {
                    signal?.addEventListener('abort', onAbort, {once: true});
                }
            });
        } finally {
            signal?.removeEventListener('abort', onAbort);
        }
    }

    /**
     * Node entry for a NodeDirectory (PlacementRouter).
     * @param {Record<string, number[]>} handlers types the worker module registers
     * @param {number} load
     * @returns {NodeInfo}
     */
    public info(handlers: Readonly<Record<string, readonly number[]>>, load: number = 0): NodeInfo {
        return {id: this.node, handlers: handlers, credentials: [], labels: {pool: 'workers'}, load: load};
    }

    /**
     * Steps running now.
     * @returns {number}
     */
    public running(): number {
        return this._slots.reduce((sum: number, s: Slot): number => sum + s.pending.size, 0);
    }

    /**
     * Stop all workers (pending steps fail).
     * @returns {Promise<void>}
     */
    public async close(): Promise<void> {
        this._closed = true;

        const slots = this._slots;

        this._slots = [];
        await Promise.all(slots.map(async(s: Slot): Promise<number> => s.worker.terminate()));
    }

    /**
     * Answer a credential question of a worker with the credentials of the calling step.
     * @param {Slot} slot
     * @param {object} question
     */
    protected _answer(slot: Slot, question: {credential: number; id: number; name: string;}): void {
        const post = (message: WorkerPoolRequest): void => slot.worker.postMessage(message);
        const access = slot.pending.get(question.id)?.credentials;

        if (access === undefined) {
            post({credential: question.credential, error: `no credentials for step ${question.id}`});
            return;
        }

        access.get(question.name).then((secret): void => {
            post({credential: question.credential, value: secret.reveal()});
        }, (e: unknown): void => {
            post({credential: question.credential, error: e instanceof Error ? e.message : String(e)});
        });
    }

    /**
     * Start one worker.
     * @returns {Promise<Slot>}
     */
    protected async _spawn(): Promise<Slot> {
        const worker = new Worker(new URL('./WorkerPoolWorker.js', import.meta.url), {
            workerData: {module: this._module, node: this.node, data: this._data},
            ...this._limits === undefined ? {} : {resourceLimits: this._limits}
        });
        const slot: Slot = {worker: worker, pending: new Map<number, Pending>()};

        await new Promise<void>((resolve: () => void, reject: (e: unknown) => void): void => {
            const onMessage = (message: WorkerPoolMessage): void => {
                if ('ready' in message) {
                    worker.off('message', onMessage);
                    worker.off('error', reject);

                    if (message.ready) {
                        resolve();
                    } else {
                        worker.terminate().catch((): undefined => undefined);
                        reject(new Error(`WorkerPool: handler module failed: ${message.error}`));
                    }
                }
            };

            worker.on('message', onMessage);
            worker.once('error', reject);
        });

        worker.on('message', (message: WorkerPoolMessage): void => {
            if ('credential' in message) {
                this._answer(slot, message);
            } else if ('id' in message) {
                const pending = slot.pending.get(message.id);

                slot.pending.delete(message.id);
                pending?.resolve(message.result as RemoteStepResult);
            }
        });

        const fail = (error: unknown): void => {
            for (const pending of slot.pending.values()) {
                pending.reject(error instanceof Error ? error : new Error(`worker exited: ${String(error)}`));
            }

            slot.pending.clear();

            const index = this._slots.indexOf(slot);

            if (index >= 0) {
                this._slots.splice(index, 1);

                if (!this._closed) {
                    this._spawn().then((s: Slot): void => {
                        this._slots.push(s);
                    }, (): void => undefined);
                }
            }
        };

        worker.on('error', fail);
        worker.on('exit', (code: number): void => {
            if (!this._closed) {
                fail(new Error(`worker exited with code ${code}`));
            }
        });

        return slot;
    }

}