import type { Params } from '../Runtime/Params.js';
import { type ParamSpec } from '../Schemas/index.js';
export declare class ListParam {
    static get(params: Params, field: string, type: string): unknown[];
    static put(params: Params, config: {
        field: string;
        target?: string;
    }, list: unknown[]): Params;
    static target(config: {
        field: string;
        target?: string;
    }): string;
    static specs(input: readonly ParamSpec[], config: {
        field?: string;
        target?: string;
    }, description: string): ParamSpec[];
    static check(paths: Record<string, string | undefined>, issues?: string[]): void;
    static key(value: unknown): string;
}
