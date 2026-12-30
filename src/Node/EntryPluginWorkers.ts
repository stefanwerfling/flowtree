// New: isolated entry plugin: run() of its entries in an own WorkerPool
import type {ResourceLimits} from 'node:worker_threads';
import type {EntryPluginInfo} from '../Plugin/EntryPluginBase.js';
import {DelegatedHandler} from '../Runtime/DelegatedHandler.js';
import type {AnyEntryHandler, EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import type {EntryPluginModuleData} from './EntryPluginModule.js';
import {WorkerPool} from './WorkerPool.js';

/**
 * Options of EntryPluginWorkers.
 */
export type EntryPluginWorkersOptions = {

    /**
     * Module of the plugin (file URL or absolute path), loaded again in every worker.
     */
    main: string | URL;
    info: EntryPluginInfo;

    /**
     * Workers, default 1.
     */
    size?: number;

    /**
     * Limits per worker, e.g. {maxOldGenerationSizeMb: 256}.
     */
    resourceLimits?: ResourceLimits;
};

/**
 * EntryPluginWorkers - runs the steps of one entry plugin in worker threads:
 * - the host still loads the plugin in its own thread for the metadata (ports, config schema, compile, join)
 * - wrap() turns its handlers into DelegatedHandlers: run() goes to a worker that loaded the plugin again
 * - a blocking or crashing step (endless loop, process.exit(), heap limit) only hits the worker: the step fails
 *   (retry settings apply), the worker is replaced, the event loop of the host keeps running
 * - credentials are asked back from the host per step (values stay in the process), ctx.signal aborts the step
 * Not a security sandbox: workers share the process (file system, network, env).
 */
export class EntryPluginWorkers {

    public readonly pool: WorkerPool;

    /**
     * Constructor.
     * @param {EntryPluginWorkersOptions} options
     */
    public constructor(options: EntryPluginWorkersOptions) {
        const data: EntryPluginModuleData = {
            main: options.main instanceof URL ? options.main.href : options.main,
            info: options.info
        };

        this.pool = new WorkerPool({
            module: new URL('./EntryPluginModule.js', import.meta.url),
            size: options.size ?? 1,
            node: `plugin:${options.info.definition.name}`,
            data: data,
            ...options.resourceLimits === undefined ? {} : {resourceLimits: options.resourceLimits}
        });
    }

    /**
     * Start the workers (each loads the plugin; rejects when it fails there).
     * @returns {Promise<void>}
     */
    public async start(): Promise<void> {
        await this.pool.start();
    }

    /**
     * Handler with run() in the workers.
     * @param {AnyEntryHandler} handler
     * @returns {AnyEntryHandler}
     */
    public wrap(handler: AnyEntryHandler): AnyEntryHandler {
        return DelegatedHandler.wrap(handler, this.pool, {node: this.pool.node});
    }

    /**
     * Register all handlers of a registry (the plugin's own one) delegated into another.
     * @param {EntryHandlerRegistry} from
     * @param {EntryHandlerRegistry} to
     */
    public registerInto(from: EntryHandlerRegistry, to: EntryHandlerRegistry): void {
        for (const handler of from.list()) {
            to.register(this.wrap(handler));
        }
    }

    /**
     * Steps running in the workers.
     * @returns {number}
     */
    public running(): number {
        return this.pool.running();
    }

    /**
     * Stop the workers.
     * @returns {Promise<void>}
     */
    public async close(): Promise<void> {
        await this.pool.close();
    }

}