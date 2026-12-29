export class EntryHandlerRegistry {
    _types = new Map();
    _aliases = new Map();
    register(handler, aliases = []) {
        const versions = (this._types.get(handler.type) ?? []).filter((h) => h.version !== handler.version);
        versions.push(handler);
        versions.sort((a, b) => a.version - b.version);
        this._types.set(handler.type, versions);
        for (const alias of aliases) {
            this._aliases.set(alias, handler.type);
        }
        return this;
    }
    unregister(type, version) {
        if (version === undefined) {
            this._types.delete(type);
            return;
        }
        const versions = (this._types.get(type) ?? []).filter((h) => h.version !== version);
        if (versions.length === 0) {
            this._types.delete(type);
        }
        else {
            this._types.set(type, versions);
        }
    }
    resolveName(type) {
        if (this._types.has(type)) {
            return type;
        }
        return this._aliases.get(type) ?? null;
    }
    has(type) {
        return this.resolveName(type) !== null;
    }
    get(type, version) {
        const name = this.resolveName(type);
        const versions = name === null ? undefined : this._types.get(name);
        if (versions === undefined) {
            return null;
        }
        if (version === undefined) {
            return versions[versions.length - 1] ?? null;
        }
        return versions.find((h) => h.version === version) ?? null;
    }
    resolve(type, version) {
        const exact = this.get(type, version);
        if (exact !== null) {
            return { handler: exact, migrate: false };
        }
        const latest = this.get(type);
        if (latest !== null && latest.version > version && latest.migrate !== undefined) {
            return { handler: latest, migrate: true };
        }
        return null;
    }
    versions(type) {
        const name = this.resolveName(type);
        return (name === null ? [] : this._types.get(name) ?? []).map((h) => h.version);
    }
    list() {
        return [...this._types.values()].map((v) => v[v.length - 1]);
    }
}
//# sourceMappingURL=EntryHandlerRegistry.js.map