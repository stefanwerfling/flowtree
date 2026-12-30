import { DelegatedHandler } from '../Runtime/DelegatedHandler.js';
import { WorkerPool } from './WorkerPool.js';
export class EntryPluginWorkers {
    pool;
    constructor(options) {
        const data = {
            main: options.main instanceof URL ? options.main.href : options.main,
            info: options.info
        };
        this.pool = new WorkerPool({
            module: new URL('./EntryPluginModule.js', import.meta.url),
            size: options.size ?? 1,
            node: `plugin:${options.info.definition.name}`,
            data: data,
            ...options.resourceLimits === undefined ? {} : { resourceLimits: options.resourceLimits }
        });
    }
    async start() {
        await this.pool.start();
    }
    wrap(handler) {
        return DelegatedHandler.wrap(handler, this.pool, { node: this.pool.node });
    }
    registerInto(from, to) {
        for (const handler of from.list()) {
            to.register(this.wrap(handler));
        }
    }
    running() {
        return this.pool.running();
    }
    async close() {
        await this.pool.close();
    }
}
//# sourceMappingURL=EntryPluginWorkers.js.map