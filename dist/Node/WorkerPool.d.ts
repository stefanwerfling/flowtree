import { type ResourceLimits, Worker } from 'node:worker_threads';
import type { RemoteStepRequest, RemoteStepResult } from '../Schemas/index.js';
import type { CredentialAccess } from '../Spi/CredentialProvider.js';
import type { NodeInfo } from '../Spi/ExecutionRouter.js';
import type { RemoteCallOptions, RemoteExecutor } from '../Spi/RemoteExecutor.js';
export type WorkerPoolOptions = {
    module: string | URL;
    size?: number;
    node?: string;
    data?: unknown;
    resourceLimits?: ResourceLimits;
};
type Pending = {
    resolve: (r: RemoteStepResult) => void;
    reject: (e: unknown) => void;
    credentials?: CredentialAccess;
};
type Slot = {
    worker: Worker;
    pending: Map<number, Pending>;
};
export declare class WorkerPool implements RemoteExecutor {
    readonly node: string;
    protected _module: string;
    protected _size: number;
    protected _data: unknown;
    protected _limits: ResourceLimits | undefined;
    protected _slots: Slot[];
    protected _seq: number;
    protected _closed: boolean;
    constructor(options: WorkerPoolOptions);
    start(): Promise<void>;
    call(_node: string, request: RemoteStepRequest, options?: RemoteCallOptions): Promise<RemoteStepResult>;
    info(handlers: Readonly<Record<string, readonly number[]>>, load?: number): NodeInfo;
    running(): number;
    close(): Promise<void>;
    protected _answer(slot: Slot, question: {
        credential: number;
        id: number;
        name: string;
    }): void;
    protected _spawn(): Promise<Slot>;
}
export {};
