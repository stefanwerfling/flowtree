// New: stable hash of the executable part of a workflow definition
import type {EdgeDefinition, EntryDefinition, WorkflowDefinition} from '../Schemas/index.js';

/**
 * WorkflowHash - canonical JSON (sorted keys) of entries (without name/ui/meta), edges and settings, hashed with two
 * seeded cyrb53 rounds (106 bit, hex). Detects whether a process runs on a changed definition; not a security hash.
 * Pure JS so the library stays usable in browsers.
 */
export class WorkflowHash {

    /**
     * Hash of a definition.
     * @param {WorkflowDefinition} def
     * @returns {string}
     */
    public static of(def: WorkflowDefinition): string {
        const canonical = WorkflowHash.canonical({
            entries: def.entries.map((e: EntryDefinition): unknown => ({
                id: e.id,
                type: e.type,
                typeVersion: e.typeVersion,
                config: e.config,
                credentials: e.credentials ?? {},
                settings: e.settings ?? {}
            })),
            edges: def.edges.map((e: EdgeDefinition): unknown => e),
            settings: def.settings ?? {}
        });

        return `${WorkflowHash.cyrb53(canonical, 1)}${WorkflowHash.cyrb53(canonical, 2)}`;
    }

    /**
     * JSON with sorted object keys, undefined values dropped.
     * @param {unknown} value
     * @returns {string}
     */
    public static canonical(value: unknown): string {
        if (Array.isArray(value)) {
            return `[${value.map((v: unknown): string => WorkflowHash.canonical(v ?? null)).join(',')}]`;
        }

        if (typeof value === 'object' && value !== null) {
            const parts = Object.keys(value).sort()
            .filter((k: string): boolean => (value as Record<string, unknown>)[k] !== undefined)
            .map((k: string): string => `${JSON.stringify(k)}:${WorkflowHash.canonical((value as Record<string, unknown>)[k])}`);

            return `{${parts.join(',')}}`;
        }

        return JSON.stringify(value) ?? 'null';
    }

    /**
     * cyrb53 (public domain, bryc), 53 bit as 14 hex chars.
     * @param {string} str
     * @param {number} seed
     * @returns {string}
     */
    public static cyrb53(str: string, seed: number): string {
        /* eslint-disable no-bitwise -- hash function */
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
        /* eslint-enable no-bitwise */
    }

}