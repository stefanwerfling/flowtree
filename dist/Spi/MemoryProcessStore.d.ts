import { type ProcessState, type WorkflowDefinition } from '../Schemas/index.js';
import type { Lease, ProcessFilter, ProcessStore } from './ProcessStore.js';
type LeaseEntry = {
    token: string;
    expiresAt: number;
};
export declare class MemoryProcessStore implements ProcessStore {
    protected _processes: Map<string, string>;
    protected _definitions: Map<string, Map<number, string>>;
    protected _leases: Map<string, LeaseEntry>;
    protected _now: () => number;
    protected _leaseCounter: number;
    constructor(now?: () => number);
    static matches(state: ProcessState, filter: ProcessFilter): boolean;
    save(state: ProcessState): Promise<void>;
    load(id: string): Promise<ProcessState | null>;
    delete(id: string): Promise<void>;
    find(filter: ProcessFilter): AsyncIterable<ProcessState>;
    count(filter: ProcessFilter): Promise<number>;
    lease(id: string, ttlMs: number): Promise<Lease | null>;
    saveDefinition(def: WorkflowDefinition): Promise<void>;
    loadDefinition(id: string, version?: number): Promise<WorkflowDefinition | null>;
}
export {};
