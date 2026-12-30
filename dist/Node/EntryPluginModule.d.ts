import type { EntryPluginInfo } from '../Plugin/EntryPluginBase.js';
import type { EntryHandlerRegistry } from '../Runtime/EntryHandlerRegistry.js';
export type EntryPluginModuleData = {
    main: string;
    info: EntryPluginInfo;
};
export declare const register: (registry: EntryHandlerRegistry, data: unknown) => Promise<void>;
