// New: registry of entry handlers (type name + version)
import type {EntryHandler} from './EntryHandler.js';

/**
 * Handler of any config type.
 */
 
export type AnyEntryHandler = EntryHandler<any>;

/**
 * Result of EntryHandlerRegistry.resolve().
 */
export type HandlerResolve = {

    /**
     * Handler to run.
     */
    handler: AnyEntryHandler;

    /**
     * The handler is newer than the requested version: migrate the config.
     */
    migrate: boolean;
};

/**
 * EntryHandlerRegistry - type name (or alias) + version -> handler.
 */
export class EntryHandlerRegistry {

    /**
     * Versions by type name, sorted ascending.
     */
    protected _types: Map<string, AnyEntryHandler[]> = new Map<string, AnyEntryHandler[]>();

    /**
     * Aliases -> type name.
     */
    protected _aliases: Map<string, string> = new Map<string, string>();

    /**
     * Register a handler (replaces the same type + version).
     * @param {AnyEntryHandler} handler
     * @param {string[]} aliases further type names accepted in definitions
     * @returns {this}
     */
    public register(handler: AnyEntryHandler, aliases: readonly string[] = []): this {
        const versions = (this._types.get(handler.type) ?? []).filter((h: AnyEntryHandler): boolean => h.version !== handler.version);

        versions.push(handler);
        versions.sort((a: AnyEntryHandler, b: AnyEntryHandler): number => a.version - b.version);
        this._types.set(handler.type, versions);

        for (const alias of aliases) {
            this._aliases.set(alias, handler.type);
        }

        return this;
    }

    /**
     * Remove a type (all versions) or one version.
     * @param {string} type
     * @param {number} version
     */
    public unregister(type: string, version?: number): void {
        if (version === undefined) {
            this._types.delete(type);
            return;
        }

        const versions = (this._types.get(type) ?? []).filter((h: AnyEntryHandler): boolean => h.version !== version);

        if (versions.length === 0) {
            this._types.delete(type);
        } else {
            this._types.set(type, versions);
        }
    }

    /**
     * Type name of a name or alias.
     * @param {string} type
     * @returns {string|null}
     */
    public resolveName(type: string): string | null {
        if (this._types.has(type)) {
            return type;
        }

        return this._aliases.get(type) ?? null;
    }

    /**
     * Type is registered.
     * @param {string} type
     * @returns {boolean}
     */
    public has(type: string): boolean {
        return this.resolveName(type) !== null;
    }

    /**
     * Handler of exactly this version, or the latest version without a version.
     * @param {string} type
     * @param {number} version
     * @returns {AnyEntryHandler|null}
     */
    public get(type: string, version?: number): AnyEntryHandler | null {
        const name = this.resolveName(type);
        const versions = name === null ? undefined : this._types.get(name);

        if (versions === undefined) {
            return null;
        }

        if (version === undefined) {
            return versions[versions.length - 1] ?? null;
        }

        return versions.find((h: AnyEntryHandler): boolean => h.version === version) ?? null;
    }

    /**
     * Handler for a definition: the exact version, else the latest newer version that can migrate.
     * @param {string} type
     * @param {number} version
     * @returns {HandlerResolve|null}
     */
    public resolve(type: string, version: number): HandlerResolve | null {
        const exact = this.get(type, version);

        if (exact !== null) {
            return {handler: exact, migrate: false};
        }

        const latest = this.get(type);

        if (latest !== null && latest.version > version && latest.migrate !== undefined) {
            return {handler: latest, migrate: true};
        }

        return null;
    }

    /**
     * Registered versions of a type.
     * @param {string} type
     * @returns {number[]}
     */
    public versions(type: string): number[] {
        const name = this.resolveName(type);

        return (name === null ? [] : this._types.get(name) ?? []).map((h: AnyEntryHandler): number => h.version);
    }

    /**
     * All handlers (latest version per type).
     * @returns {AnyEntryHandler[]}
     */
    public list(): AnyEntryHandler[] {
        return [...this._types.values()].map((v: AnyEntryHandler[]): AnyEntryHandler => v[v.length - 1]);
    }

}