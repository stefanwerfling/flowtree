export const isEntryPlugin = (value) => {
    const v = value;
    return typeof v === 'object' && v !== null &&
        typeof v.getName === 'function' &&
        typeof v.onEnable === 'function' &&
        typeof v.onDisable === 'function' &&
        typeof v.registerEntries === 'function';
};
//# sourceMappingURL=EntryPlugin.js.map