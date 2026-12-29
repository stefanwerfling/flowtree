import type { Entry } from './Entry.js';
export type EntryConstructor<T extends Entry = Entry> = new () => T;
export declare class EntryTypeRegistry {
    protected static _types: Map<string, EntryConstructor>;
    protected static _aliases: Map<string, string>;
    static register<T extends Entry>(name: string, ctor: EntryConstructor<T>, aliases?: string[]): void;
    static unregister(name: string): void;
    static resolveName(name: string): string | null;
    static has(name: string): boolean;
    static get(name: string): EntryConstructor | null;
    static create(name: string): Entry | null;
    static getName(ctor: abstract new (...args: never[]) => unknown): string | null;
    static getNames(): string[];
}
