// New: replaces the class_exists()/new $class dynamic instantiation (Entry::cast, EntryList::createEntry)
import type {Entry} from './Entry.js';

/**
 * Constructor of an entry type (all constructor arguments must be optional).
 */
export type EntryConstructor<T extends Entry = Entry> = new () => T;

/**
 * EntryTypeRegistry - type name -> entry constructor, used to create entries on JSON import.
 * The type name is what is written as `class` in the exported workflow.
 */
export class EntryTypeRegistry {

    /**
     * Types by name.
     */
    protected static _types: Map<string, EntryConstructor> = new Map<string, EntryConstructor>();

    /**
     * Aliases (further accepted type names) -> name.
     */
    protected static _aliases: Map<string, string> = new Map<string, string>();

    /**
     * Register an entry type (replaces an existing registration with the same name).
     * @param {string} name type name written to `class`
     * @param {EntryConstructor} ctor
     * @param {string[]} aliases further names accepted on import
     */
    public static register<T extends Entry>(name: string, ctor: EntryConstructor<T>, aliases: string[] = []): void {
        EntryTypeRegistry._types.set(name, ctor);

        for (const alias of aliases) {
            EntryTypeRegistry._aliases.set(alias, name);
        }
    }

    /**
     * Remove a type and its aliases.
     * @param {string} name
     */
    public static unregister(name: string): void {
        EntryTypeRegistry._types.delete(name);

        for (const [alias, target] of EntryTypeRegistry._aliases) {
            if (target === name) {
                EntryTypeRegistry._aliases.delete(alias);
            }
        }
    }

    /**
     * Resolve a name or alias.
     * @param {string} name
     * @returns {string|null}
     */
    public static resolveName(name: string): string | null {
        if (EntryTypeRegistry._types.has(name)) {
            return name;
        }

        return EntryTypeRegistry._aliases.get(name) ?? null;
    }

    public static has(name: string): boolean {
        return EntryTypeRegistry.resolveName(name) !== null;
    }

    /**
     * Constructor by name or alias.
     * @param {string} name
     * @returns {EntryConstructor|null}
     */
    public static get(name: string): EntryConstructor | null {
        const resolved = EntryTypeRegistry.resolveName(name);

        return resolved === null ? null : EntryTypeRegistry._types.get(resolved) ?? null;
    }

    /**
     * Create an entry by name or alias, null if unknown.
     * @param {string} name
     * @returns {Entry|null}
     */
    public static create(name: string): Entry | null {
        const ctor = EntryTypeRegistry.get(name);

        return ctor === null ? null : new ctor();
    }

    /**
     * Registered name of a constructor (exact class, no inheritance), null if not registered.
     * @param {Function} ctor
     * @returns {string|null}
     */
    public static getName(ctor: abstract new (...args: never[]) => unknown): string | null {
        for (const [name, tctor] of EntryTypeRegistry._types) {
            if (tctor === ctor) {
                return name;
            }
        }

        return null;
    }

    public static getNames(): string[] {
        return [...EntryTypeRegistry._types.keys()];
    }

}