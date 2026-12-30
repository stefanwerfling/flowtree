// New: entry handler whose run() executes behind a RemoteExecutor.call() (e.g. a WorkerPool per plugin)
import {Protocol} from '../Protocol/Protocol.js';
import {StepResultCodec} from '../Protocol/StepResultCodec.js';
import type {CredentialRef, RemoteStepRequest} from '../Schemas/index.js';
import type {RemoteExecutor} from '../Spi/RemoteExecutor.js';
import type {AnyEntryHandler} from './EntryHandlerRegistry.js';
import type {RunContext} from './EntryHandler.js';
import type {Params} from './Params.js';
import type {StepResult} from './StepResult.js';

/**
 * Options of DelegatedHandler.wrap().
 */
export type DelegatedHandlerOptions = {

    /**
     * Node id passed to call() (e.g. WorkerPool.node).
     */
    node: string;

    /**
     * Owner field of the requests, default "local".
     */
    owner?: string;
};

/**
 * DelegatedHandler - keeps the metadata of a handler (ports, config schema, compile, migrate, join run where the
 * runtime is) and sends run() through RemoteExecutor.call():
 * - the request carries params, compiled config, ctx.deadline and the declared credential slots (by name only);
 *   values are asked back through ctx.credentials (RemoteCallOptions.credentials)
 * - ctx.signal aborts the delegated step (RemoteCallOptions.signal)
 * - global data is not sent (the delegated step sees an empty read-only global), no subprocess()
 * - compiled config and params must be structured-cloneable / JSON
 */
export class DelegatedHandler {

    protected static _seq: number = 0;

    /**
     * Wrap a handler.
     * @param {AnyEntryHandler} handler
     * @param {RemoteExecutor} executor must have call()
     * @param {DelegatedHandlerOptions} options
     * @returns {AnyEntryHandler}
     */
    public static wrap(handler: AnyEntryHandler, executor: RemoteExecutor, options: DelegatedHandlerOptions): AnyEntryHandler {
        const call = executor.call?.bind(executor);

        if (call === undefined) {
            throw new Error(`DelegatedHandler: executor of "${handler.type}" has no call()`);
        }

        // prototype chain instead of a spread: class handlers keep their methods (outputs, compile, ...)
        const wrapped = Object.create(handler) as AnyEntryHandler;

        Object.defineProperty(wrapped, 'run', {
            enumerable: true,
            value: async(ctx: RunContext, params: Params, config: Record<string, unknown>): Promise<StepResult> => {
                const answer = await call(options.node, DelegatedHandler.request(handler, ctx, params, config, options.owner ?? 'local'), {
                    signal: ctx.signal,
                    credentials: ctx.credentials
                });

                return StepResultCodec.fromRemote(answer);
            }
        });

        return wrapped;
    }

    /**
     * Request of a delegated step.
     * @param {AnyEntryHandler} handler
     * @param {RunContext} ctx
     * @param {Params} params
     * @param {Record<string, unknown>} config
     * @param {string} owner
     * @returns {RemoteStepRequest}
     */
    public static request(handler: AnyEntryHandler, ctx: RunContext, params: Params, config: Record<string, unknown>, owner: string): RemoteStepRequest {
        const credentials: Record<string, CredentialRef> = {};

        for (const slot of handler.credentials ?? []) {
            if (ctx.credentials.has(slot.name)) {
                credentials[slot.name] = {id: slot.name, type: slot.type};
            }
        }

        return {
            protocol: Protocol.VERSION,
            request: `${ctx.process.id}/${ctx.token.id}/${++DelegatedHandler._seq}`,
            owner: owner,
            process: ctx.process.id,
            tenant: ctx.process.tenant,
            token: ctx.token.id,
            port: ctx.token.port,
            attempt: ctx.token.attempt,
            entry: {
                workflow: ctx.entry.workflow,
                id: ctx.entry.id,
                type: ctx.entry.type,
                typeVersion: ctx.entry.typeVersion,
                name: ctx.entry.name,
                config: config,
                credentials: credentials
            },
            params: {...params},
            global: {},
            deadline: ctx.deadline,
            trace: false
        };
    }

}