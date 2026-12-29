// New: base class of entry plugins
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';
import type {EntryPlugin, EntryPluginManifest} from './EntryPlugin.js';

/**
 * Info the host passes to the constructor (figtree PluginInformation compatible).
 */
export type EntryPluginInfo = {
    definition: EntryPluginManifest;
    path: string;
};

/**
 * EntryPluginBase - convenience base of an entry plugin: name from the manifest, onEnable / onDisable without work.
 *
 * ```ts
 * export default class MyPlugin extends EntryPluginBase {
 *     public registerEntries(registry: EntryHandlerRegistry): void {
 *         registry.register(new MyHandler());
 *     }
 * }
 * ```
 */
export abstract class EntryPluginBase implements EntryPlugin {

    protected _info: EntryPluginInfo;

    /**
     * Constructor.
     * @param {EntryPluginInfo} info
     * @param {unknown} _host plugin manager of the host
     */
    public constructor(info: EntryPluginInfo, _host?: unknown) {
        this._info = info;
    }

    public getName(): string {
        return this._info.definition.name;
    }

    /**
     * Manifest.
     * @returns {EntryPluginManifest}
     */
    public getManifest(): EntryPluginManifest {
        return this._info.definition;
    }

    public async onEnable(): Promise<boolean> {
        return true;
    }

    public async onDisable(): Promise<boolean> {
        return true;
    }

    public abstract registerEntries(registry: EntryHandlerRegistry): void;

}