import { parentPort, workerData } from 'node:worker_threads';
import { registerBasicHandlers } from '../Handlers/BasicHandlers.js';
import { EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
import { StepExecutor } from '../Runtime/StepExecutor.js';
const data = workerData;
const port = parentPort;
if (port !== null) {
    try {
        const mod = await import(data.module);
        const api = mod.register === undefined && mod.default !== undefined ? mod.default : mod;
        const registry = registerBasicHandlers(new EntryHandlerRegistry());
        await api.register?.(registry);
        const credentials = api.credentials?.();
        const executor = new StepExecutor(credentials === undefined ?
            { node: data.node, handlers: registry } :
            { node: data.node, handlers: registry, credentials: credentials });
        port.on('message', (message) => {
            executor.execute(message.request).then((result) => {
                port.postMessage({ id: message.id, result: result });
            }, (e) => {
                port.postMessage({ id: message.id, result: { error: String(e) } });
            });
        });
        port.postMessage({ ready: true });
    }
    catch (e) {
        port.postMessage({ ready: false, error: e instanceof Error ? e.message : String(e) });
    }
}
//# sourceMappingURL=WorkerPoolWorker.js.map