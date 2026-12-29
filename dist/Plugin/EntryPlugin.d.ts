import type { EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
export type EntryPluginManifest = {
    name: string;
    description: string;
    version: string;
    author: string;
    url: string;
    main: string;
    main_directory?: string[];
    distHash?: string;
};
export type EntryPlugin = {
    getName(): string;
    onEnable(): Promise<boolean>;
    onDisable(): Promise<boolean>;
    registerEntries(registry: EntryHandlerRegistry): void;
};
export declare const isEntryPlugin: (value: unknown) => value is EntryPlugin;
