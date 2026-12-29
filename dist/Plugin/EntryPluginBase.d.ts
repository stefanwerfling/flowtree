import type { EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
import type { EntryPlugin, EntryPluginManifest } from './EntryPlugin.js';
export type EntryPluginInfo = {
    definition: EntryPluginManifest;
    path: string;
};
export declare abstract class EntryPluginBase implements EntryPlugin {
    protected _info: EntryPluginInfo;
    constructor(info: EntryPluginInfo, _host?: unknown);
    getName(): string;
    getManifest(): EntryPluginManifest;
    onEnable(): Promise<boolean>;
    onDisable(): Promise<boolean>;
    abstract registerEntries(registry: EntryHandlerRegistry): void;
}
