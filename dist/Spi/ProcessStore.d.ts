import type { ProcessState, ProcessStatus, StopReason, WorkflowDefinition } from '../Schemas/index.js';
export type ProcessFilter = {
    workflow?: string;
    status?: ProcessStatus | readonly ProcessStatus[];
    entry?: string;
    reason?: StopReason;
    parentId?: string;
    rootId?: string;
    triggerSource?: string;
    tenant?: string;
    dueBefore?: number;
};
export type Lease = {
    readonly processId: string;
    readonly token: string;
    readonly expiresAt: number;
    renew(ttlMs: number): Promise<boolean>;
    release(): Promise<void>;
};
export type ProcessStore = {
    save(state: ProcessState): Promise<void>;
    load(id: string): Promise<ProcessState | null>;
    delete(id: string): Promise<void>;
    find(filter: ProcessFilter): AsyncIterable<ProcessState>;
    count(filter: ProcessFilter): Promise<number>;
    lease(id: string, ttlMs: number): Promise<Lease | null>;
    saveDefinition(def: WorkflowDefinition): Promise<void>;
    loadDefinition(id: string, version?: number): Promise<WorkflowDefinition | null>;
};
