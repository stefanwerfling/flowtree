export class WorkflowHash {
    static of(def) {
        const canonical = WorkflowHash.canonical({
            entries: def.entries.map((e) => ({
                id: e.id,
                type: e.type,
                typeVersion: e.typeVersion,
                config: e.config,
                credentials: e.credentials ?? {},
                settings: e.settings ?? {}
            })),
            edges: def.edges.map((e) => e),
            settings: def.settings ?? {}
        });
        return `${WorkflowHash.cyrb53(canonical, 1)}${WorkflowHash.cyrb53(canonical, 2)}`;
    }
    static canonical(value) {
        if (Array.isArray(value)) {
            return `[${value.map((v) => WorkflowHash.canonical(v ?? null)).join(',')}]`;
        }
        if (typeof value === 'object' && value !== null) {
            const parts = Object.keys(value).sort()
                .filter((k) => value[k] !== undefined)
                .map((k) => `${JSON.stringify(k)}:${WorkflowHash.canonical(value[k])}`);
            return `{${parts.join(',')}}`;
        }
        return JSON.stringify(value) ?? 'null';
    }
    static cyrb53(str, seed) {
        let h1 = 0xdeadbeef ^ seed;
        let h2 = 0x41c6ce57 ^ seed;
        for (let i = 0; i < str.length; i++) {
            const ch = str.charCodeAt(i);
            h1 = Math.imul(h1 ^ ch, 2654435761);
            h2 = Math.imul(h2 ^ ch, 1597334677);
        }
        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
        h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
        h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
        return ((4294967296 * (2097151 & h2)) + (h1 >>> 0)).toString(16).padStart(14, '0');
    }
}
//# sourceMappingURL=WorkflowHash.js.map