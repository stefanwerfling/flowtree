import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
export class WorkerPool {
    node;
    _module;
    _size;
    _slots = [];
    _seq = 0;
    _closed = false;
    constructor(options) {
        this.node = options.node ?? 'workers';
        this._module = options.module instanceof URL ? options.module.href : options.module;
        this._size = Math.max(1, options.size ?? availableParallelism() - 1);
    }
    async start() {
        const missing = this._size - this._slots.length;
        await Promise.all(Array.from({ length: missing }, async () => {
            this._slots.push(await this._spawn());
        }));
    }
    async call(_node, request) {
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
        return new Promise((resolve, reject) => {
            slot.pending.set(id, { resolve: resolve, reject: reject });
            slot.worker.postMessage({ id: id, request: request });
        });
    }
    info(handlers, load = 0) {
        return { id: this.node, handlers: handlers, credentials: [], labels: { pool: 'workers' }, load: load };
    }
    running() {
        return this._slots.reduce((sum, s) => sum + s.pending.size, 0);
    }
    async close() {
        this._closed = true;
        const slots = this._slots;
        this._slots = [];
        await Promise.all(slots.map(async (s) => s.worker.terminate()));
    }
    async _spawn() {
        const worker = new Worker(new URL('./WorkerPoolWorker.js', import.meta.url), { workerData: { module: this._module, node: this.node } });
        const slot = { worker: worker, pending: new Map() };
        await new Promise((resolve, reject) => {
            const onMessage = (message) => {
                if ('ready' in message) {
                    worker.off('message', onMessage);
                    worker.off('error', reject);
                    if (message.ready) {
                        resolve();
                    }
                    else {
                        worker.terminate().catch(() => undefined);
                        reject(new Error(`WorkerPool: handler module failed: ${message.error}`));
                    }
                }
            };
            worker.on('message', onMessage);
            worker.once('error', reject);
        });
        worker.on('message', (message) => {
            if ('id' in message) {
                const pending = slot.pending.get(message.id);
                slot.pending.delete(message.id);
                pending?.resolve(message.result);
            }
        });
        const fail = (error) => {
            for (const pending of slot.pending.values()) {
                pending.reject(error instanceof Error ? error : new Error(`worker exited: ${String(error)}`));
            }
            slot.pending.clear();
            const index = this._slots.indexOf(slot);
            if (index >= 0) {
                this._slots.splice(index, 1);
                if (!this._closed) {
                    this._spawn().then((s) => {
                        this._slots.push(s);
                    }, () => undefined);
                }
            }
        };
        worker.on('error', fail);
        worker.on('exit', (code) => {
            if (!this._closed) {
                fail(new Error(`worker exited with code ${code}`));
            }
        });
        return slot;
    }
}
//# sourceMappingURL=WorkerPool.js.map