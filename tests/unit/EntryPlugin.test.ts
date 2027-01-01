// New: tests of the entry plugin contract (EntryPluginBase, isEntryPlugin, registration)
import {describe, expect, it} from 'vitest';
import {EntryHandlerRegistry, EntryPluginBase, isEntryPlugin, Ports, Step} from '../../src/index.js';

class DemoPlugin extends EntryPluginBase {

    public registerEntries(registry: EntryHandlerRegistry): void {
        registry.register({type: 'Demo', version: 1, outputs: () => [{name: Ports.ACTION}], run: () => Step.next(Ports.ACTION, {demo: true})});
    }

}

describe('EntryPlugin', () => {
    it('registers entries and takes the name from the manifest', async() => {
        const plugin = new DemoPlugin({definition: {name: 'flowtree-plugin-demo', description: '', version: '1.0.0', author: '', url: '', main: 'dist/index.js'}, path: '/x'});
        const registry = new EntryHandlerRegistry();

        expect(isEntryPlugin(plugin)).toBe(true);
        expect(await plugin.onEnable()).toBe(true);
        plugin.registerEntries(registry);
        expect(plugin.getName()).toBe('flowtree-plugin-demo');
        expect(registry.versions('Demo')).toEqual([1]);
    });

    it('recognizes plugins structurally only', () => {
        expect(isEntryPlugin(null)).toBe(false);
        expect(isEntryPlugin({getName: () => 'x', onEnable: async() => true, onDisable: async() => true})).toBe(false);
        expect(isEntryPlugin({getName: () => 'x', onEnable: async() => true, onDisable: async() => true, registerEntries: () => undefined})).toBe(true);
    });
});