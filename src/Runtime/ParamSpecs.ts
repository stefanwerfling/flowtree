// New: design-time param lists (U1, docs/ui-roadmap.md): what an entry adds / removes, for pickers in a UI
import {FormFieldType, type FormSpec, type ParamSpec, ParamType} from '../Schemas/index.js';

/**
 * ParamSpecs - pure helpers on lists of ParamSpec (design-time view of the params a token carries). Paths are dot
 * paths; setting or removing a path also replaces / removes its children. Lists are never mutated.
 */
export class ParamSpecs {

    /**
     * Path equals `path` or lies below it.
     * @param {string} candidate
     * @param {string} path
     * @returns {boolean}
     */
    public static isWithin(candidate: string, path: string): boolean {
        return candidate === path || candidate.startsWith(`${path}.`);
    }

    /**
     * Set (add or replace) params: a set path replaces itself and its children.
     * @param {readonly ParamSpec[]} list
     * @param {ParamSpec[]} specs
     * @returns {ParamSpec[]}
     */
    public static set(list: readonly ParamSpec[], ...specs: ParamSpec[]): ParamSpec[] {
        let result = [...list];

        for (const spec of specs) {
            if (spec.path === '') {
                continue;
            }

            result = result.filter((s: ParamSpec): boolean => !ParamSpecs.isWithin(s.path, spec.path));
            result.push(spec);
        }

        return result;
    }

    /**
     * Remove params with their children.
     * @param {readonly ParamSpec[]} list
     * @param {string[]} paths
     * @returns {ParamSpec[]}
     */
    public static remove(list: readonly ParamSpec[], ...paths: string[]): ParamSpec[] {
        return list.filter((s: ParamSpec): boolean => !paths.some((p: string): boolean => ParamSpecs.isWithin(s.path, p)));
    }

    /**
     * Keep only the given top-level keys (with their children).
     * @param {readonly ParamSpec[]} list
     * @param {readonly string[]} keys
     * @returns {ParamSpec[]}
     */
    public static keepOnly(list: readonly ParamSpec[], keys: readonly string[]): ParamSpec[] {
        return list.filter((s: ParamSpec): boolean => keys.some((k: string): boolean => ParamSpecs.isWithin(s.path, k)));
    }

    /**
     * Move a param (with its children) to another path; nothing happens when it is unknown.
     * @param {readonly ParamSpec[]} list
     * @param {string} from
     * @param {string} to
     * @returns {ParamSpec[]}
     */
    public static rename(list: readonly ParamSpec[], from: string, to: string): ParamSpec[] {
        const moved = list.filter((s: ParamSpec): boolean => ParamSpecs.isWithin(s.path, from))
        .map((s: ParamSpec): ParamSpec => ({...s, path: `${to}${s.path.slice(from.length)}`}));

        if (moved.length === 0) {
            return [...list];
        }

        return ParamSpecs.set(ParamSpecs.remove(list, from), ...moved);
    }

    /**
     * Copy a param (with its children) to another path; unknown sources give an `unknown` param.
     * @param {readonly ParamSpec[]} list
     * @param {string} from
     * @param {string} to
     * @returns {ParamSpec[]}
     */
    public static copy(list: readonly ParamSpec[], from: string, to: string): ParamSpec[] {
        const copied = list.filter((s: ParamSpec): boolean => ParamSpecs.isWithin(s.path, from))
        .map((s: ParamSpec): ParamSpec => {
            const c: ParamSpec = {...s, path: `${to}${s.path.slice(from.length)}`};

            delete c.source;
            return c;
        });

        if (copied.length === 0) {
            return ParamSpecs.set(list, {path: to, type: ParamType.unknown});
        }

        return ParamSpecs.set(list, ...copied);
    }

    /**
     * Find a param.
     * @param {readonly ParamSpec[]} list
     * @param {string} path
     * @returns {ParamSpec|undefined}
     */
    public static get(list: readonly ParamSpec[], path: string): ParamSpec | undefined {
        return list.find((s: ParamSpec): boolean => s.path === path);
    }

    /**
     * Type of a literal value.
     * @param {unknown} value
     * @returns {ParamType}
     */
    public static typeOf(value: unknown): ParamType {
        if (Array.isArray(value)) {
            return ParamType.array;
        }

        switch (typeof value) {
            case 'string':
                return ParamType.string;

            case 'number':
                return ParamType.number;

            case 'boolean':
                return ParamType.boolean;

            case 'object':
                return value === null ? ParamType.unknown : ParamType.object;

            default:
                return ParamType.unknown;
        }
    }

    /**
     * Params of a literal value under `path` (objects one level per key, recursively).
     * @param {string} path
     * @param {unknown} value
     * @param {number} depth
     * @returns {ParamSpec[]}
     */
    public static fromValue(path: string, value: unknown, depth: number = 4): ParamSpec[] {
        const specs: ParamSpec[] = [{path: path, type: ParamSpecs.typeOf(value)}];

        if (depth > 0 && typeof value === 'object' && value !== null && !Array.isArray(value)) {
            for (const [key, child] of Object.entries(value)) {
                specs.push(...ParamSpecs.fromValue(`${path}.${key}`, child, depth - 1));
            }
        }

        return specs;
    }

    /**
     * Type of a form field value.
     * @param {FormFieldType} type
     * @returns {ParamType}
     */
    public static formType(type: FormFieldType): ParamType {
        switch (type) {
            case FormFieldType.number:
                return ParamType.number;

            case FormFieldType.boolean:
                return ParamType.boolean;

            case FormFieldType.date:
            case FormFieldType.datetime:
                return ParamType.date;

            case FormFieldType.multiselect:
                return ParamType.array;

            case FormFieldType.file:
                return ParamType.unknown;

            default:
                return ParamType.string;
        }
    }

    /**
     * Params of the values of a form (info fields carry no value), under `prefix` (empty = top level).
     * @param {FormSpec|undefined} form
     * @param {string} prefix
     * @returns {ParamSpec[]}
     */
    public static fromForm(form: FormSpec | undefined, prefix: string = ''): ParamSpec[] {
        const specs: ParamSpec[] = [];

        for (const field of form?.fields ?? []) {
            if (field.type === FormFieldType.info || field.key === '') {
                continue;
            }

            const spec: ParamSpec = {
                path: prefix === '' ? field.key : `${prefix}.${field.key}`,
                type: ParamSpecs.formType(field.type),
                label: field.label
            };

            if (field.help !== undefined) {
                spec.description = field.help;
            }

            if (field.required !== true && field.readOnly !== true) {
                spec.partial = true;
            }

            specs.push(spec);
        }

        return specs;
    }

    /**
     * Union of the lists arriving on several edges: a path missing on one edge is partial, differing types give
     * `unknown`; sorted by path.
     * @param {readonly (readonly ParamSpec[])[]} lists
     * @returns {ParamSpec[]}
     */
    public static union(lists: readonly (readonly ParamSpec[])[]): ParamSpec[] {
        const merged = new Map<string, ParamSpec>();
        const seen = new Map<string, number>();

        for (const list of lists) {
            for (const spec of list) {
                const known = merged.get(spec.path);

                seen.set(spec.path, (seen.get(spec.path) ?? 0) + 1);

                if (known === undefined) {
                    merged.set(spec.path, {...spec});
                    continue;
                }

                if (known.type !== spec.type) {
                    known.type = ParamType.unknown;
                }

                if (known.source !== spec.source) {
                    delete known.source;
                }

                if (spec.partial === true) {
                    known.partial = true;
                }

                known.label ??= spec.label;
                known.description ??= spec.description;
            }
        }

        return [...merged.values()].map((spec: ParamSpec): ParamSpec => {
            if ((seen.get(spec.path) ?? 0) < lists.length) {
                spec.partial = true;
            }

            if (spec.label === undefined) {
                delete spec.label;
            }

            if (spec.description === undefined) {
                delete spec.description;
            }

            return spec;
        }).sort((a: ParamSpec, b: ParamSpec): number => a.path.localeCompare(b.path));
    }

    /**
     * Same params (path, type, partial, source).
     * @param {readonly ParamSpec[]} a
     * @param {readonly ParamSpec[]} b
     * @returns {boolean}
     */
    public static equals(a: readonly ParamSpec[], b: readonly ParamSpec[]): boolean {
        if (a.length !== b.length) {
            return false;
        }

        const key = (s: ParamSpec): string => `${s.path}|${s.type}|${s.partial === true ? 1 : 0}|${s.source ?? ''}`;
        const set = new Set(a.map(key));

        return b.every((s: ParamSpec): boolean => set.has(key(s)));
    }

}