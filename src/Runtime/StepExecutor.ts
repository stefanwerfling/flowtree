// New: executes single steps for other nodes (remote side of the protocol)
import {Logger} from '../Core/Logger/Logger.js';
import {Protocol} from '../Protocol/Protocol.js';
import {StepResultCodec} from '../Protocol/StepResultCodec.js';
import {type RemoteStepRequest, type RemoteStepResult, SchemaRemoteStepRequest, type StopError} from '../Schemas/index.js';
import type {CredentialProvider} from '../Spi/CredentialProvider.js';
import {CredentialAccessor} from './CredentialAccessor.js';
import type {RunContext} from './EntryHandler.js';
import type {EntryHandlerRegistry} from './EntryHandlerRegistry.js';
import {ReadonlyGlobalData} from './ReadonlyGlobalData.js';
import type {StepResult} from './StepResult.js';

/**
 * Options of StepExecutor.
 */
export type StepExecutorOptions = {

    /**
     * Id of this (the executing) node.
     */
    node: string;
    handlers: EntryHandlerRegistry;
    credentials?: CredentialProvider;
    now?: () => number;
    logger?: Logger;
};

/**
 * Serialize an error.
 * @param {unknown} e
 * @returns {StopError}
 */
const toStopError = (e: unknown): StopError => {
    if (e instanceof Error) {
        const error: StopError = {name: e.name, message: e.message};
        const code = (e as {code?: unknown;}).code;

        if (typeof code === 'string' || typeof code === 'number') {
            error.code = code;
        }

        return error;
    }

    return {name: 'Error', message: String(e)};
};

/**
 * StepExecutor - runs one step of a RemoteStepRequest with a local handler and returns the RemoteStepResult.
 * The context is reduced: global data is a read-only snapshot, subprocess() is not available, credentials are
 * resolved with the vault of this node. Never throws: errors (also invalid requests) are part of the result.
 */
export class StepExecutor {

    protected _options: StepExecutorOptions;

    protected _now: () => number;

    protected _logger: Logger;

    /**
     * Constructor.
     * @param {StepExecutorOptions} options
     */
    public constructor(options: StepExecutorOptions) {
        this._options = options;
        this._now = options.now ?? Date.now;
        this._logger = options.logger ?? Logger.getChildLogger('StepExecutor');
    }

    /**
     * Execute a step.
     * @param {unknown} data RemoteStepRequest (validated here)
     * @returns {Promise<RemoteStepResult>}
     */
    public async execute(data: unknown): Promise<RemoteStepResult> {
        const t0 = this._now();
        const raw = data as Partial<RemoteStepRequest> | null;
        const result: RemoteStepResult = {
            protocol: Protocol.VERSION,
            request: typeof raw?.request === 'string' ? raw.request : '',
            process: typeof raw?.process === 'string' ? raw.process : '',
            token: typeof raw?.token === 'string' ? raw.token : '',
            node: this._options.node,
            ms: 0
        };

        try {
            const request = Protocol.assert(SchemaRemoteStepRequest, data, 'remote step request');
            const step = await this._run(request);

            result.result = StepResultCodec.toData(step);
        } catch (e) {
            result.error = toStopError(e);
        }

        result.ms = this._now() - t0;

        return result;
    }

    /**
     * Run the handler.
     * @param {RemoteStepRequest} request
     * @returns {Promise<StepResult>}
     */
    protected async _run(request: RemoteStepRequest): Promise<StepResult> {
        const {entry} = request;
        const handler = this._options.handlers.get(entry.type, entry.typeVersion);

        if (handler === null) {
            const error = new Error(`node "${this._options.node}" has no handler "${entry.type}" version ${entry.typeVersion}`);

            (error as Error & {code: string;}).code = 'NO_HANDLER';
            throw error;
        }

        const abort = new AbortController();
        const ctx: RunContext = {
            process: {id: request.process, workflow: entry.workflow, version: 0, tenant: request.tenant, parentId: null, rootId: null, meta: {}},
            token: {id: request.token, port: request.port, attempt: request.attempt, scope: []},
            entry: {workflow: entry.workflow, id: entry.id, type: entry.type, typeVersion: entry.typeVersion, name: entry.name},
            signal: abort.signal,
            deadline: request.deadline,
            global: new ReadonlyGlobalData(request.global),
            credentials: new CredentialAccessor(entry.credentials, this._options.credentials ?? null, {
                node: this._options.node,
                tenant: request.tenant,
                process: request.process,
                workflow: entry.workflow,
                entry: entry.id
            }),
            logger: this._logger,
            remote: true,
            persistent: false,
            now: this._now,
            subprocess: (): never => {
                throw new Error('subprocess() is not available in remote steps');
            }
        };

        const run = Promise.resolve(handler.run(ctx, request.params, entry.config));

        if (entry.timeout === undefined) {
            return run;
        }

        const ms = entry.timeout;
        let timer: ReturnType<typeof setTimeout> | undefined;

        try {
            return await Promise.race([
                run,
                new Promise<never>((_resolve: unknown, reject: (e: unknown) => void): void => {
                    timer = setTimeout((): void => {
                        const error = new Error(`entry "${entry.id}" timed out after ${ms} ms`);

                        error.name = 'TimeoutError';
                        abort.abort(error);
                        reject(error);
                    }, ms);
                })
            ]);
        } finally {
            clearTimeout(timer);
        }
    }

}