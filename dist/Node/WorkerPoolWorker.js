import { parentPort, workerData } from 'node:worker_threads';
import { registerBasicHandlers } from '../Handlers/BasicHandlers.js';
import { EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
import { StepExecutor } from '../Runtime/StepExecutor.js';
import { Secret } from '../Spi/Secret.js';
const data = workerData;
const port = parentPort;
if (port !== null) {
    const send = (message) => port.postMessage(message);
    try {
        const mod = await import(data.module);
        const api = mod.register === undefined && mod.default !== undefined ? mod.default : mod;
        const registry = registerBasicHandlers(new EntryHandlerRegistry());
        await api.register?.(registry, data.data);
        const own = api.credentials?.();
        const shared = own === undefined ? null : new StepExecutor({ node: data.node, handlers: registry, credentials: own });
        const aborts = new Map();
        const questions = new Map();
        let seq = 0;
        const askBack = (id) => ({
            has: () => true,
            resolve: async (ref) => new Promise((resolve, reject) => {
                const question = ++seq;
                questions.set(question, { resolve: (v) => resolve(new Secret(v)), reject: reject });
                send({ credential: question, id: id, name: ref.id });
            })
        });
        port.on('message', (message) => {
            if ('cancel' in message) {
                aborts.get(message.cancel)?.abort(new Error('cancelled by the caller'));
                return;
            }
            if ('credential' in message) {
                const question = questions.get(message.credential);
                questions.delete(message.credential);
                if ('error' in message) {
                    question?.reject(new Error(message.error));
                }
                else {
                    question?.resolve(message.value);
                }
                return;
            }
            const abort = new AbortController();
            const executor = shared ?? new StepExecutor({ node: data.node, handlers: registry, credentials: askBack(message.id) });
            aborts.set(message.id, abort);
            executor.execute(message.request, { signal: abort.signal }).then((result) => {
                send({ id: message.id, result: result });
            }, (e) => {
                send({ id: message.id, result: { error: String(e) } });
            }).finally(() => {
                aborts.delete(message.id);
            });
        });
        send({ ready: true });
    }
    catch (e) {
        send({ ready: false, error: e instanceof Error ? e.message : String(e) });
    }
}
//# sourceMappingURL=WorkerPoolWorker.js.map