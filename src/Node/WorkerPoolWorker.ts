// New: worker thread of WorkerPool (executes steps with StepExecutor)
import {parentPort, workerData} from 'node:worker_threads';
import {registerBasicHandlers} from '../Handlers/BasicHandlers.js';
import {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import {StepExecutor} from '../Runtime/StepExecutor.js';
import type {WorkerPoolModule, WorkerPoolRequest} from './WorkerPoolModule.js';

const data = workerData as {module: string; node: string;};
const port = parentPort;

if (port !== null) {
    try {
        const mod = await import(data.module) as WorkerPoolModule & {default?: WorkerPoolModule;};
        const api: WorkerPoolModule = mod.register === undefined && mod.default !== undefined ? mod.default : mod;
        const registry = registerBasicHandlers(new EntryHandlerRegistry());

        await api.register?.(registry);

        const credentials = api.credentials?.();
        const executor = new StepExecutor(credentials === undefined ?
            {node: data.node, handlers: registry} :
            {node: data.node, handlers: registry, credentials: credentials});

        port.on('message', (message: WorkerPoolRequest): void => {
            executor.execute(message.request).then((result: unknown): void => {
                port.postMessage({id: message.id, result: result});
            }, (e: unknown): void => {
                port.postMessage({id: message.id, result: {error: String(e)}});
            });
        });

        port.postMessage({ready: true});
    } catch (e) {
        port.postMessage({ready: false, error: e instanceof Error ? e.message : String(e)});
    }
}