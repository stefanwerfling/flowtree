import type { RemoteStepRequest, RemoteStepResult } from '../Schemas/index.js';
export type RemoteExecutor = {
    call?(node: string, request: RemoteStepRequest): Promise<RemoteStepResult>;
    execute?(node: string, request: RemoteStepRequest): Promise<void>;
    cancel?(node: string, request: string): Promise<void>;
};
