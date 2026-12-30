import type { RemoteStepRequest, RemoteStepResult } from '../Schemas/index.js';
import type { CredentialAccess } from './CredentialProvider.js';
export type RemoteCallOptions = {
    signal?: AbortSignal;
    credentials?: CredentialAccess;
};
export type RemoteExecutor = {
    call?(node: string, request: RemoteStepRequest, options?: RemoteCallOptions): Promise<RemoteStepResult>;
    execute?(node: string, request: RemoteStepRequest): Promise<void>;
    cancel?(node: string, request: string): Promise<void>;
};
