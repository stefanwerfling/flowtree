// New: persistence SPI of processes and definitions
import type {ProcessState, ProcessStatus, StopReason, WorkflowDefinition} from '../Schemas/index.js';

/**
 * Filter of ProcessStore.find() / count().
 */
export type ProcessFilter = {
    workflow?: string;
    status?: ProcessStatus | readonly ProcessStatus[];

    /**
     * A token is on this entry.
     */
    entry?: string;

    /**
     * A token stopped with this reason.
     */
    reason?: StopReason;
    parentId?: string;
    rootId?: string;
    triggerSource?: string;
    tenant?: string;

    /**
     * wakeAt <= dueBefore (scheduler).
     */
    dueBefore?: number;
};

/**
 * Exclusive right to run a process.
 */
export type Lease = {
    readonly processId: string;
    readonly token: string;
    readonly expiresAt: number;
    renew(ttlMs: number): Promise<boolean>;
    release(): Promise<void>;
};

/**
 * Store of processes and workflow definitions.
 */
export type ProcessStore = {

    /**
     * Save; checks state.revision against the stored one (StoreException CONFLICT) and increments it.
     */
    save(state: ProcessState): Promise<void>;
    load(id: string): Promise<ProcessState | null>;

    /**
     * Delete a process with all processes of its root.
     */
    delete(id: string): Promise<void>;
    find(filter: ProcessFilter): AsyncIterable<ProcessState>;
    count(filter: ProcessFilter): Promise<number>;

    /**
     * Lease a process (null = held by someone else).
     */
    lease(id: string, ttlMs: number): Promise<Lease | null>;
    saveDefinition(def: WorkflowDefinition): Promise<void>;

    /**
     * A version, or the latest without a version.
     */
    loadDefinition(id: string, version?: number): Promise<WorkflowDefinition | null>;
};