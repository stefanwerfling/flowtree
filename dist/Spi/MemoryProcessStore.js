import { StoreException } from './StoreException.js';
export class MemoryProcessStore {
    _processes = new Map();
    _definitions = new Map();
    _leases = new Map();
    _now;
    _leaseCounter = 0;
    constructor(now = Date.now) {
        this._now = now;
    }
    static matches(state, filter) {
        if (filter.status !== undefined) {
            const list = typeof filter.status === 'string' ? [filter.status] : filter.status;
            if (!list.includes(state.status)) {
                return false;
            }
        }
        return (filter.workflow === undefined || state.workflow === filter.workflow) &&
            (filter.entry === undefined || state.tokens.some((t) => t.entry === filter.entry)) &&
            (filter.reason === undefined || state.tokens.some((t) => t.stop?.reason === filter.reason)) &&
            (filter.parentId === undefined || state.parentId === filter.parentId) &&
            (filter.rootId === undefined || state.rootId === filter.rootId) &&
            (filter.triggerSource === undefined || state.triggerSource === filter.triggerSource) &&
            (filter.tenant === undefined || state.tenant === filter.tenant) &&
            (filter.dueBefore === undefined || (state.wakeAt !== null && state.wakeAt <= filter.dueBefore));
    }
    async save(state) {
        const stored = this._processes.get(state.id);
        const revision = stored === undefined ? 0 : JSON.parse(stored).revision;
        if (revision !== state.revision) {
            throw new StoreException(`Process "${state.id}" was changed (stored revision ${revision}, given ${state.revision})`, StoreException.CONFLICT);
        }
        state.revision++;
        this._processes.set(state.id, JSON.stringify(state));
    }
    async load(id) {
        const stored = this._processes.get(id);
        return stored === undefined ? null : JSON.parse(stored);
    }
    async delete(id) {
        this._processes.delete(id);
        this._leases.delete(id);
        for (const [pid, stored] of this._processes) {
            if (JSON.parse(stored).rootId === id) {
                this._processes.delete(pid);
                this._leases.delete(pid);
            }
        }
    }
    async *find(filter) {
        for (const stored of [...this._processes.values()]) {
            const state = JSON.parse(stored);
            if (MemoryProcessStore.matches(state, filter)) {
                yield state;
            }
        }
    }
    async count(filter) {
        let count = 0;
        for await (const _state of this.find(filter)) {
            count++;
        }
        return count;
    }
    async lease(id, ttlMs) {
        const now = this._now();
        const held = this._leases.get(id);
        if (held !== undefined && held.expiresAt > now) {
            return null;
        }
        const token = `lease-${++this._leaseCounter}`;
        const entry = { token: token, expiresAt: now + ttlMs };
        this._leases.set(id, entry);
        return {
            processId: id,
            token: token,
            expiresAt: entry.expiresAt,
            renew: async (ttl) => {
                if (this._leases.get(id)?.token !== token) {
                    return false;
                }
                entry.expiresAt = this._now() + ttl;
                return true;
            },
            release: async () => {
                if (this._leases.get(id)?.token === token) {
                    this._leases.delete(id);
                }
            }
        };
    }
    async saveDefinition(def) {
        const versions = this._definitions.get(def.id) ?? new Map();
        versions.set(def.version, JSON.stringify(def));
        this._definitions.set(def.id, versions);
    }
    async loadDefinition(id, version) {
        const versions = this._definitions.get(id);
        if (versions === undefined) {
            return null;
        }
        const v = version ?? Math.max(...versions.keys());
        const stored = versions.get(v);
        return stored === undefined ? null : JSON.parse(stored);
    }
}
//# sourceMappingURL=MemoryProcessStore.js.map