import type { ResourceLimits } from 'node:worker_threads';
import type { EntryPluginInfo } from '../Plugin/EntryPluginBase.js';
import type { AnyEntryHandler, EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
import { WorkerPool } from './WorkerPool.js';
export type EntryPluginWorkersOptions = {
    main: string | URL;
    info: EntryPluginInfo;
    size?: number;
    resourceLimits?: ResourceLimits;
};
export declare class EntryPluginWorkers {
    readonly pool: WorkerPool;
    constructor(options: EntryPluginWorkersOptions);
    start(): Promise<void>;
    wrap(handler: AnyEntryHandler): AnyEntryHandler;
    registerInto(from: EntryHandlerRegistry, to: EntryHandlerRegistry): void;
    running(): number;
    close(): Promise<void>;
}
