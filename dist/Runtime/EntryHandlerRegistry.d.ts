import type { EntryHandler } from './EntryHandler.js';
export type AnyEntryHandler = EntryHandler<any>;
export type HandlerResolve = {
    handler: AnyEntryHandler;
    migrate: boolean;
};
export declare class EntryHandlerRegistry {
    protected _types: Map<string, AnyEntryHandler[]>;
    protected _aliases: Map<string, string>;
    register(handler: AnyEntryHandler, aliases?: readonly string[]): this;
    unregister(type: string, version?: number): void;
    resolveName(type: string): string | null;
    has(type: string): boolean;
    get(type: string, version?: number): AnyEntryHandler | null;
    resolve(type: string, version: number): HandlerResolve | null;
    versions(type: string): number[];
    list(): AnyEntryHandler[];
}
