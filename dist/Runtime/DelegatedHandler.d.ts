import type { RemoteStepRequest } from '../Schemas/index.js';
import type { RemoteExecutor } from '../Spi/RemoteExecutor.js';
import type { AnyEntryHandler } from './EntryHandlerRegistry.js';
import type { RunContext } from './EntryHandler.js';
import type { Params } from './Params.js';
export type DelegatedHandlerOptions = {
    node: string;
    owner?: string;
};
export declare class DelegatedHandler {
    protected static _seq: number;
    static wrap(handler: AnyEntryHandler, executor: RemoteExecutor, options: DelegatedHandlerOptions): AnyEntryHandler;
    static request(handler: AnyEntryHandler, ctx: RunContext, params: Params, config: Record<string, unknown>, owner: string): RemoteStepRequest;
}
