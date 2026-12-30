import type { EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
import type { CredentialProvider } from '../Spi/CredentialProvider.js';
export type WorkerPoolModule = {
    register?(registry: EntryHandlerRegistry, data: unknown): void | Promise<void>;
    credentials?(): CredentialProvider;
};
export type WorkerPoolRequest = {
    id: number;
    request: unknown;
} | {
    cancel: number;
} | {
    credential: number;
    value: unknown;
} | {
    credential: number;
    error: string;
};
export type WorkerPoolMessage = {
    ready: true;
} | {
    ready: false;
    error: string;
} | {
    id: number;
    result: unknown;
} | {
    credential: number;
    id: number;
    name: string;
};
