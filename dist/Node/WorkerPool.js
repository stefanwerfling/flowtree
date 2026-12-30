import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
export class WorkerPool {
    node;
    _module;
    _size;
    _data;
    _limits;
    _slots = [];
    _seq = 0;
    _closed = false;
    constructor(options) {
        this.node = options.node ?? 'workers';
        this._module = options.module instanceof URL ? options.module.href : options.module;
        this._size = Math.max(1, options.size ?? availableParallelism() - 1);
        this._data = options.data;
        this._limits = options.resourceLimits;
    }
    async start() {
        const missing = this._size - this._slots.length;
        await Promise.all(Array.from({ length: missing }, async () => {
            this._slots.push(await this._spawn());
        }));
    }
    async call(_node, request, options = {}) {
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
        const { signal } = options;
        const post = (message) => slot.worker.postMessage(message);
        const onAbort = () => post({ cancel: id });
        try {
            return await new Promise((resolve, reject) => {
                const pending = { resolve: resolve, reject: reject };
                if (options.credentials !== undefined) {
                    pending.credentials = options.credentials;
                }
                slot.pending.set(id, pending);
                post({ id: id, request: request });
                if (signal?.aborted === true) {
                    onAbort();
                }
                else {
                    signal?.addEventListener('abort', onAbort, { once: true });
                }
            });
        }
        finally {
            signal?.removeEventListener('abort', onAbort);
        }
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
    _answer(slot, question) {
        const post = (message) => slot.worker.postMessage(message);
        const access = slot.pending.get(question.id)?.credentials;
        if (access === undefined) {
            post({ credential: question.credential, error: `no credentials for step ${question.id}` });
            return;
        }
        access.get(question.name).then((secret) => {
            post({ credential: question.credential, value: secret.reveal() });
        }, (e) => {
            post({ credential: question.credential, error: e instanceof Error ? e.message : String(e) });
        });
    }
    async _spawn() {
        const worker = new Worker(new URL('./WorkerPoolWorker.js', import.meta.url), {
            workerData: { module: this._module, node: this.node, data: this._data },
            ...this._limits === undefined ? {} : { resourceLimits: this._limits }
        });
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
            if ('credential' in message) {
                this._answer(slot, message);
            }
            else if ('id' in message) {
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