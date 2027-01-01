// New: list helpers of the list entries (Filter, Sort, Limit, Unique)
import {ParamPath} from '../Runtime/ParamPath.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {type ParamSpec, ParamType} from '../Schemas/index.js';

/**
 * ListParam - reads the list param of a list entry, writes the result and describes it for the editor.
 */
export class ListParam {

    /**
     * The list at a path (throws when it is no list; a missing param is an empty list).
     * @param {Params} params
     * @param {string} field
     * @param {string} type entry type for the message
     * @returns {unknown[]}
     */
    public static get(params: Params, field: string, type: string): unknown[] {
        const value = ParamPath.get(params, field);

        if (value === undefined || value === null) {
            return [];
        }

        if (!Array.isArray(value)) {
            throw new Error(`${type}: param "${field}" is not a list`);
        }

        return value;
    }

    /**
     * Params with the result at the target (default the field).
     * @param {Params} params
     * @param {{field: string; target?: string}} config
     * @param {unknown[]} list
     * @returns {Params}
     */
    public static put(params: Params, config: {field: string; target?: string;}, list: unknown[]): Params {
        return ParamPath.set(params, ListParam.target(config), list);
    }

    /**
     * Target path.
     * @param {{field: string; target?: string}} config
     * @returns {string}
     */
    public static target(config: {field: string; target?: string;}): string {
        return config.target === undefined || config.target === '' ? config.field : config.target;
    }

    /**
     * Param specs: the result a list at the target (the element type of the list kept).
     * @param {readonly ParamSpec[]} input
     * @param {{field: string; target?: string}} config
     * @param {string} description
     * @returns {ParamSpec[]}
     */
    public static specs(input: readonly ParamSpec[], config: {field?: string; target?: string;}, description: string): ParamSpec[] {
        if (config.field === undefined || config.field === '') {
            return [...input];
        }

        const target = ListParam.target({field: config.field, target: config.target});

        if (target === config.field) {
            return [...input];
        }

        const copied = ParamSpecs.copy(input, config.field, target).filter((s: ParamSpec): boolean => ParamSpecs.isWithin(s.path, target));

        return ParamSpecs.set(input, ...copied, {path: target, type: ParamType.array, description: description});
    }

    /**
     * Check the paths of a config (throws with all problems).
     * @param {Record<string, string|undefined>} paths name -> path
     * @param {string[]} [issues] more problems
     */
    public static check(paths: Record<string, string | undefined>, issues: string[] = []): void {
        for (const [name, path] of Object.entries(paths)) {
            if (path !== undefined && path !== '') {
                try {
                    ParamPath.parse(path);
                } catch (e) {
                    issues.push(`${name}: ${e instanceof Error ? e.message : String(e)}`);
                }
            }
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
    }

    /**
     * Key of a value for equality (objects with sorted keys).
     * @param {unknown} value
     * @returns {string}
     */
    public static key(value: unknown): string {
        const norm = (v: unknown): unknown => {
            if (Array.isArray(v)) {
                return v.map(norm);
            }

            if (v !== null && typeof v === 'object') {
                return Object.fromEntries(Object.keys(v).sort().map((k: string): [string, unknown] => [k, norm((v as Record<string, unknown>)[k])]));
            }

            return v;
        };

        return JSON.stringify(norm(value)) ?? 'undefined';
    }

}