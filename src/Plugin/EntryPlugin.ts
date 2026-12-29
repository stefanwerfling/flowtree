// New: plugin contract for entry packages (hosts: flowtree-node, other TypeScript projects)
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';

/**
 * Manifest of an entry plugin: the "flowtree" key of its package.json (same fields as a figtree plugin definition).
 */
export type EntryPluginManifest = {
    name: string;
    description: string;
    version: string;
    author: string;
    url: string;

    /**
     * Module (relative to the package) whose default export is the plugin class.
     */
    main: string;
    main_directory?: string[];

    /**
     * Merkle hash of the dist directory, checked when the host requires it.
     */
    distHash?: string;
};

/**
 * Entry plugin: a package that brings entry handlers. The host constructs the default export of `main` with
 * (info, host) — `info.definition` is the manifest —, calls onEnable(), then registerEntries() on every engine of the
 * process, and onDisable() on shutdown. Handlers must be stateless or keep their state outside the process (a host
 * may run many workers and nodes); config schemas must not change after registration (they are compiled).
 */
export type EntryPlugin = {
    getName(): string;
    onEnable(): Promise<boolean>;
    onDisable(): Promise<boolean>;

    /**
     * Register the handlers of the plugin (types should be unique, e.g. prefixed with the plugin name).
     */
    registerEntries(registry: EntryHandlerRegistry): void;
};

/**
 * Is the value an entry plugin (structural check, plugins may use their own copy of flowtree).
 * @param {unknown} value
 * @returns {boolean}
 */
export const isEntryPlugin = (value: unknown): value is EntryPlugin => {
    const v = value as Partial<Record<keyof EntryPlugin, unknown>> | null;

    return typeof v === 'object' && v !== null &&
        typeof v.getName === 'function' &&
        typeof v.onEnable === 'function' &&
        typeof v.onDisable === 'function' &&
        typeof v.registerEntries === 'function';
};