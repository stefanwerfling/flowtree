export declare class ParamPath {
    protected static readonly _FORBIDDEN: Set<string>;
    protected static readonly _cache: Map<string, readonly string[]>;
    static parse(path: string): readonly string[];
    static get(data: unknown, path: string): unknown;
    static has(data: unknown, path: string): boolean;
    static set(data: Readonly<Record<string, unknown>>, path: string, value: unknown): Record<string, unknown>;
    static remove(data: Readonly<Record<string, unknown>>, path: string): Record<string, unknown>;
    protected static _setIn(node: unknown, keys: readonly string[], i: number, value: unknown, remove: boolean): unknown;
}
