// New: worker thread pool as RemoteExecutor (CPU-heavy steps off the main thread)
import {availableParallelism} from 'node:os';
import {Worker} from 'node:worker_threads';
import type {RemoteStepRequest, RemoteStepResult} from '../Schemas/index.js';
import type {NodeInfo} from '../Spi/ExecutionRouter.js';
import type {RemoteExecutor} from '../Spi/RemoteExecutor.js';
import type {WorkerPoolMessage} from './WorkerPoolModule.js';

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
};

/**
 * Pending call.
 */
type Pending = {resolve: (r: RemoteStepResult) => void; reject: (e: unknown) => void;};

/**
 * Worker with its pending calls.
 */
type Slot = {worker: Worker; pending: Map<number, Pending>;};

/**
 * WorkerPool - runs steps in worker threads. It is a RemoteExecutor (call()): route steps to `pool.node`
 * (e.g. PlacementRouter with pool.info() in the node directory, or a router by type) and pass the pool as
 * RuntimeOptions.remote. Steps get the reduced remote context (read-only global, no subprocess()).
 * A crashed worker fails its pending steps (error, retry settings apply) and is replaced.
 */
export class WorkerPool implements RemoteExecutor {

    public readonly node: string;

    protected _module: string;

    protected _size: number;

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

    public async call(_node: string, request: RemoteStepRequest): Promise<RemoteStepResult> {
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

        return new Promise<RemoteStepResult>((resolve: (r: RemoteStepResult) => void, reject: (e: unknown) => void): void => {
            slot.pending.set(id, {resolve: resolve, reject: reject});
            slot.worker.postMessage({id: id, request: request});
        });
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
     * Start one worker.
     * @returns {Promise<Slot>}
     */
    protected async _spawn(): Promise<Slot> {
        const worker = new Worker(new URL('./WorkerPoolWorker.js', import.meta.url), {workerData: {module: this._module, node: this.node}});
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
            if ('id' in message) {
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