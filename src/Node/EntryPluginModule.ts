// New: WorkerPool module that loads one entry plugin in each worker (EntryPluginWorkers)
import {isEntryPlugin} from '../Plugin/EntryPlugin.js';
import type {EntryPluginInfo} from '../Plugin/EntryPluginBase.js';
import type {EntryHandlerRegistry} from '../Runtime/EntryHandlerRegistry.js';

/**
 * WorkerPoolOptions.data of the module.
 */
export type EntryPluginModuleData = {

    /**
     * Module of the plugin (file URL or path), default export = plugin class.
     */
    main: string;
    info: EntryPluginInfo;
};

/**
 * Instantiate the plugin (constructor(info)), onEnable(), registerEntries().
 * @param {EntryHandlerRegistry} registry
 * @param {unknown} data EntryPluginModuleData
 */
export const register = async(registry: EntryHandlerRegistry, data: unknown): Promise<void> => {
    const {main, info} = data as EntryPluginModuleData;
    const mod = await import(main) as {default?: new (info: EntryPluginInfo) => unknown;};

    if (typeof mod.default !== 'function') {
        throw new Error(`plugin ${info.definition.name}: no default export`);
    }

    const plugin = new mod.default(info);

    if (!isEntryPlugin(plugin)) {
        throw new Error(`plugin ${info.definition.name}: the default export is not an entry plugin`);
    }

    if (!await plugin.onEnable()) {
        throw new Error(`plugin ${info.definition.name}: onEnable() returned false`);
    }

    plugin.registerEntries(registry);
};