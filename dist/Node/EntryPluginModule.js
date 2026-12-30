import { isEntryPlugin } from '../Plugin/EntryPlugin.js';
export const register = async (registry, data) => {
    const { main, info } = data;
    const mod = await import(main);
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
//# sourceMappingURL=EntryPluginModule.js.map