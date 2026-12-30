// New: worker thread of WorkerPool (executes steps with StepExecutor)
import {parentPort, workerData} from 'node:worker_threads';
import {registerBasicHandlers} from '../Handlers/BasicHandlers.js';
import {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import {StepExecutor} from '../Runtime/StepExecutor.js';
import type {CredentialRef} from '../Schemas/index.js';
import type {CredentialProvider} from '../Spi/CredentialProvider.js';
import {Secret} from '../Spi/Secret.js';
import type {WorkerPoolMessage, WorkerPoolModule, WorkerPoolRequest} from './WorkerPoolModule.js';

const data = workerData as {module: string; node: string; data?: unknown;};
const port = parentPort;

if (port !== null) {
    const send = (message: WorkerPoolMessage): void => port.postMessage(message);

    try {
        const mod = await import(data.module) as WorkerPoolModule & {default?: WorkerPoolModule;};
        const api: WorkerPoolModule = mod.register === undefined && mod.default !== undefined ? mod.default : mod;
        const registry = registerBasicHandlers(new EntryHandlerRegistry());

        await api.register?.(registry, data.data);

        const own = api.credentials?.();
        const shared = own === undefined ? null : new StepExecutor({node: data.node, handlers: registry, credentials: own});
        const aborts = new Map<number, AbortController>();
        const questions = new Map<number, {resolve: (v: unknown) => void; reject: (e: Error) => void;}>();
        let seq = 0;

        // credentials asked back from the caller (by slot name = ref.id, see DelegatedHandler)
        const askBack = (id: number): CredentialProvider => ({
            has: (): boolean => true,
            resolve: async(ref: CredentialRef): Promise<Secret> => new Promise<Secret>((resolve: (s: Secret) => void, reject: (e: Error) => void): void => {
                const question = ++seq;

                questions.set(question, {resolve: (v: unknown): void => resolve(new Secret(v)), reject: reject});
                send({credential: question, id: id, name: ref.id});
            })
        });

        port.on('message', (message: WorkerPoolRequest): void => {
            if ('cancel' in message) {
                aborts.get(message.cancel)?.abort(new Error('cancelled by the caller'));
                return;
            }

            if ('credential' in message) {
                const question = questions.get(message.credential);

                questions.delete(message.credential);

                if ('error' in message) {
                    question?.reject(new Error(message.error));
                } else {
                    question?.resolve(message.value);
                }

                return;
            }

            const abort = new AbortController();
            const executor = shared ?? new StepExecutor({node: data.node, handlers: registry, credentials: askBack(message.id)});

            aborts.set(message.id, abort);
            executor.execute(message.request, {signal: abort.signal}).then((result: unknown): void => {
                send({id: message.id, result: result});
            }, (e: unknown): void => {
                send({id: message.id, result: {error: String(e)}});
            }).finally((): void => {
                aborts.delete(message.id);
            });
        });

        send({ready: true});
    } catch (e) {
        send({ready: false, error: e instanceof Error ? e.message : String(e)});
    }
}