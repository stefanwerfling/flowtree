export class EntryTypeRegistry {
    static _types = new Map();
    static _aliases = new Map();
    static register(name, ctor, aliases = []) {
        EntryTypeRegistry._types.set(name, ctor);
        for (const alias of aliases) {
            EntryTypeRegistry._aliases.set(alias, name);
        }
    }
    static unregister(name) {
        EntryTypeRegistry._types.delete(name);
        for (const [alias, target] of EntryTypeRegistry._aliases) {
            if (target === name) {
                EntryTypeRegistry._aliases.delete(alias);
            }
        }
    }
    static resolveName(name) {
        if (EntryTypeRegistry._types.has(name)) {
            return name;
        }
        return EntryTypeRegistry._aliases.get(name) ?? null;
    }
    static has(name) {
        return EntryTypeRegistry.resolveName(name) !== null;
    }
    static get(name) {
        const resolved = EntryTypeRegistry.resolveName(name);
        return resolved === null ? null : EntryTypeRegistry._types.get(resolved) ?? null;
    }
    static create(name) {
        const ctor = EntryTypeRegistry.get(name);
        return ctor === null ? null : new ctor();
    }
    static getName(ctor) {
        for (const [name, tctor] of EntryTypeRegistry._types) {
            if (tctor === ctor) {
                return name;
            }
        }
        return null;
    }
    static getNames() {
        return [...EntryTypeRegistry._types.keys()];
    }
}
//# sourceMappingURL=EntryTypeRegistry.js.map