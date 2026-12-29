import { Logger } from '../Core/Logger/Logger.js';
import { Protocol } from '../Protocol/Protocol.js';
import { StepResultCodec } from '../Protocol/StepResultCodec.js';
import { SchemaRemoteStepRequest } from '../Schemas/index.js';
import { CredentialAccessor } from './CredentialAccessor.js';
import { ReadonlyGlobalData } from './ReadonlyGlobalData.js';
const toStopError = (e) => {
    if (e instanceof Error) {
        const error = { name: e.name, message: e.message };
        const code = e.code;
        if (typeof code === 'string' || typeof code === 'number') {
            error.code = code;
        }
        return error;
    }
    return { name: 'Error', message: String(e) };
};
export class StepExecutor {
    _options;
    _now;
    _logger;
    constructor(options) {
        this._options = options;
        this._now = options.now ?? Date.now;
        this._logger = options.logger ?? Logger.getChildLogger('StepExecutor');
    }
    async execute(data) {
        const t0 = this._now();
        const raw = data;
        const result = {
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
        }
        catch (e) {
            result.error = toStopError(e);
        }
        result.ms = this._now() - t0;
        return result;
    }
    async _run(request) {
        const { entry } = request;
        const handler = this._options.handlers.get(entry.type, entry.typeVersion);
        if (handler === null) {
            const error = new Error(`node "${this._options.node}" has no handler "${entry.type}" version ${entry.typeVersion}`);
            error.code = 'NO_HANDLER';
            throw error;
        }
        const abort = new AbortController();
        const ctx = {
            process: { id: request.process, workflow: entry.workflow, version: 0, tenant: request.tenant, parentId: null, rootId: null, meta: {} },
            token: { id: request.token, port: request.port, attempt: request.attempt, scope: [] },
            entry: { workflow: entry.workflow, id: entry.id, type: entry.type, typeVersion: entry.typeVersion, name: entry.name },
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
            subprocess: () => {
                throw new Error('subprocess() is not available in remote steps');
            }
        };
        const run = Promise.resolve(handler.run(ctx, request.params, entry.config));
        if (entry.timeout === undefined) {
            return run;
        }
        const ms = entry.timeout;
        let timer;
        try {
            return await Promise.race([
                run,
                new Promise((_resolve, reject) => {
                    timer = setTimeout(() => {
                        const error = new Error(`entry "${entry.id}" timed out after ${ms} ms`);
                        error.name = 'TimeoutError';
                        abort.abort(error);
                        reject(error);
                    }, ms);
                })
            ]);
        }
        finally {
            clearTimeout(timer);
        }
    }
}
//# sourceMappingURL=StepExecutor.js.map