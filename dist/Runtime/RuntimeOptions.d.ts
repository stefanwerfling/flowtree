import type { Logger } from '../Core/Logger/Logger.js';
import type { ProcessState } from '../Schemas/index.js';
import type { CredentialProvider } from '../Spi/CredentialProvider.js';
import type { CapabilityIndex, ExecutionRouter } from '../Spi/ExecutionRouter.js';
import type { RemoteExecutor } from '../Spi/RemoteExecutor.js';
import type { EntryHandlerRegistry } from './EntryHandlerRegistry.js';
import type { Limits } from './Limits.js';
import type { Params } from './Params.js';
export type RuntimeOptions = {
    handlers?: EntryHandlerRegistry;
    limits?: Partial<Limits>;
    traceLimit?: number;
    now?: () => number;
    idGenerator?: () => string;
    nodeId?: string;
    logger?: Logger;
    router?: ExecutionRouter;
    remote?: RemoteExecutor;
    capabilities?: CapabilityIndex;
    credentials?: CredentialProvider;
    remoteGlobal?: 'none' | 'all';
    remoteTimeoutMs?: number;
    remoteGraceMs?: number;
    persistentChildren?: boolean;
    onSpawn?: (child: ProcessState, parent: ProcessState) => void;
    loadWorkflow?: (id: string, version?: number) => Promise<void>;
};
export type RunOptions = {
    signal?: AbortSignal;
    merge?: 'given-wins' | 'stored-wins';
    throwOnError?: boolean;
    failFast?: boolean;
    trace?: boolean | 'params';
    limits?: Partial<Limits>;
};
export type CreateOptions = {
    id?: string;
    version?: number;
    start?: string;
    params?: Params;
    meta?: Record<string, unknown>;
    global?: Record<string, unknown>;
    tenant?: string | null;
    triggerSource?: string | null;
    parentId?: string | null;
    rootId?: string | null;
};
export type AdoptTokenReport = {
    token: string;
    entry: string;
    target: string | null;
    reason?: 'missing' | 'port-changed' | 'join-changed';
};
export type AdoptReport = {
    ok: boolean;
    from: number;
    to: number;
    tokens: AdoptTokenReport[];
    migrations: {
        entry: string;
        fromVersion: number;
        toVersion: number;
    }[];
};
