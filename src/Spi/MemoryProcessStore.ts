// New: in-memory process store
import {type ProcessState, type ProcessStatus, type Token, type WorkflowDefinition} from '../Schemas/index.js';
import type {Lease, ProcessFilter, ProcessStore} from './ProcessStore.js';
import {StoreException} from './StoreException.js';

/**
 * Stored lease.
 */
type LeaseEntry = {token: string; expiresAt: number;};

/**
 * MemoryProcessStore - processes as JSON strings in memory (every load is an independent copy, like a database).
 */
export class MemoryProcessStore implements ProcessStore {

    protected _processes: Map<string, string> = new Map<string, string>();

    protected _definitions: Map<string, Map<number, string>> = new Map<string, Map<number, string>>();

    protected _leases: Map<string, LeaseEntry> = new Map<string, LeaseEntry>();

    protected _now: () => number;

    protected _leaseCounter: number = 0;

    /**
     * Constructor.
     * @param {Function} now clock (Unix ms)
     */
    public constructor(now: () => number = Date.now) {
        this._now = now;
    }

    /**
     * Process matches a filter.
     * @param {ProcessState} state
     * @param {ProcessFilter} filter
     * @returns {boolean}
     */
    public static matches(state: ProcessState, filter: ProcessFilter): boolean {
        if (filter.status !== undefined) {
            const list: readonly ProcessStatus[] = typeof filter.status === 'string' ? [filter.status] : filter.status;

            if (!list.includes(state.status)) {
                return false;
            }
        }

        return (filter.workflow === undefined || state.workflow === filter.workflow) &&
            (filter.entry === undefined || state.tokens.some((t: Token): boolean => t.entry === filter.entry)) &&
            (filter.reason === undefined || state.tokens.some((t: Token): boolean => t.stop?.reason === filter.reason)) &&
            (filter.parentId === undefined || state.parentId === filter.parentId) &&
            (filter.rootId === undefined || state.rootId === filter.rootId) &&
            (filter.triggerSource === undefined || state.triggerSource === filter.triggerSource) &&
            (filter.tenant === undefined || state.tenant === filter.tenant) &&
            (filter.dueBefore === undefined || (state.wakeAt !== null && state.wakeAt <= filter.dueBefore));
    }

    public async save(state: ProcessState): Promise<void> {
        const stored = this._processes.get(state.id);
        const revision = stored === undefined ? 0 : (JSON.parse(stored) as ProcessState).revision;

        if (revision !== state.revision) {
            throw new StoreException(`Process "${state.id}" was changed (stored revision ${revision}, given ${state.revision})`, StoreException.CONFLICT);
        }

        state.revision++;
        this._processes.set(state.id, JSON.stringify(state));
    }

    public async load(id: string): Promise<ProcessState | null> {
        const stored = this._processes.get(id);

        return stored === undefined ? null : JSON.parse(stored) as ProcessState;
    }

    public async delete(id: string): Promise<void> {
        this._processes.delete(id);
        this._leases.delete(id);

        for (const [pid, stored] of this._processes) {
            if ((JSON.parse(stored) as ProcessState).rootId === id) {
                this._processes.delete(pid);
                this._leases.delete(pid);
            }
        }
    }

    public async* find(filter: ProcessFilter): AsyncIterable<ProcessState> {
        for (const stored of [...this._processes.values()]) {
            const state = JSON.parse(stored) as ProcessState;

            if (MemoryProcessStore.matches(state, filter)) {
                yield state;
            }
        }
    }

    public async count(filter: ProcessFilter): Promise<number> {
        let count = 0;

        for await (const _state of this.find(filter)) {
            count++;
        }

        return count;
    }

    public async lease(id: string, ttlMs: number): Promise<Lease | null> {
        const now = this._now();
        const held = this._leases.get(id);

        if (held !== undefined && held.expiresAt > now) {
            return null;
        }

        const token = `lease-${++this._leaseCounter}`;
        const entry: LeaseEntry = {token: token, expiresAt: now + ttlMs};

        this._leases.set(id, entry);

        return {
            processId: id,
            token: token,
            expiresAt: entry.expiresAt,
            renew: async(ttl: number): Promise<boolean> => {
                if (this._leases.get(id)?.token !== token) {
                    return false;
                }

                entry.expiresAt = this._now() + ttl;

                return true;
            },
            release: async(): Promise<void> => {
                if (this._leases.get(id)?.token === token) {
                    this._leases.delete(id);
                }
            }
        };
    }

    public async saveDefinition(def: WorkflowDefinition): Promise<void> {
        const versions = this._definitions.get(def.id) ?? new Map<number, string>();

        versions.set(def.version, JSON.stringify(def));
        this._definitions.set(def.id, versions);
    }

    public async loadDefinition(id: string, version?: number): Promise<WorkflowDefinition | null> {
        const versions = this._definitions.get(id);

        if (versions === undefined) {
            return null;
        }

        const v = version ?? Math.max(...versions.keys());
        const stored = versions.get(v);

        return stored === undefined ? null : JSON.parse(stored) as WorkflowDefinition;
    }

}