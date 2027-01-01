import { Logger } from '../Core/Logger/Logger.js';
import { type RemoteStepRequest, type RemoteStepResult, type StopError } from '../Schemas/index.js';
import type { CredentialProvider } from '../Spi/CredentialProvider.js';
import type { EntryHandlerRegistry } from './EntryHandlerRegistry.js';
import type { StepResult } from './StepResult.js';
export type StepExecutorOptions = {
    node: string;
    handlers: EntryHandlerRegistry;
    credentials?: CredentialProvider;
    now?: () => number;
    logger?: Logger;
};
export type StepExecuteOptions = {
    signal?: AbortSignal;
};
export declare class StepExecutor {
    protected _options: StepExecutorOptions;
    protected _now: () => number;
    protected _logger: Logger;
    constructor(options: StepExecutorOptions);
    execute(data: unknown, options?: StepExecuteOptions): Promise<RemoteStepResult>;
    protected _run(request: RemoteStepRequest, signal?: AbortSignal): Promise<StepResult>;
    protected static _cancelled(signal: AbortSignal): Error;
    protected static _toStopError(e: unknown): StopError;
}
