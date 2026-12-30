import { Protocol } from '../Protocol/Protocol.js';
import { StepResultCodec } from '../Protocol/StepResultCodec.js';
export class DelegatedHandler {
    static _seq = 0;
    static wrap(handler, executor, options) {
        const call = executor.call?.bind(executor);
        if (call === undefined) {
            throw new Error(`DelegatedHandler: executor of "${handler.type}" has no call()`);
        }
        const wrapped = Object.create(handler);
        Object.defineProperty(wrapped, 'run', {
            enumerable: true,
            value: async (ctx, params, config) => {
                const answer = await call(options.node, DelegatedHandler.request(handler, ctx, params, config, options.owner ?? 'local'), {
                    signal: ctx.signal,
                    credentials: ctx.credentials
                });
                return StepResultCodec.fromRemote(answer);
            }
        });
        return wrapped;
    }
    static request(handler, ctx, params, config, owner) {
        const credentials = {};
        for (const slot of handler.credentials ?? []) {
            if (ctx.credentials.has(slot.name)) {
                credentials[slot.name] = { id: slot.name, type: slot.type };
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
            params: { ...params },
            global: {},
            deadline: ctx.deadline,
            trace: false
        };
    }
}
//# sourceMappingURL=DelegatedHandler.js.map