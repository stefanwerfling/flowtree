import { FormFieldType, ParamType } from '../Schemas/index.js';
export class ParamSpecs {
    static isWithin(candidate, path) {
        return candidate === path || candidate.startsWith(`${path}.`);
    }
    static set(list, ...specs) {
        let result = [...list];
        for (const spec of specs) {
            if (spec.path === '') {
                continue;
            }
            result = result.filter((s) => !ParamSpecs.isWithin(s.path, spec.path));
            result.push(spec);
        }
        return result;
    }
    static remove(list, ...paths) {
        return list.filter((s) => !paths.some((p) => ParamSpecs.isWithin(s.path, p)));
    }
    static keepOnly(list, keys) {
        return list.filter((s) => keys.some((k) => ParamSpecs.isWithin(s.path, k)));
    }
    static rename(list, from, to) {
        const moved = list.filter((s) => ParamSpecs.isWithin(s.path, from))
            .map((s) => ({ ...s, path: `${to}${s.path.slice(from.length)}` }));
        if (moved.length === 0) {
            return [...list];
        }
        return ParamSpecs.set(ParamSpecs.remove(list, from), ...moved);
    }
    static copy(list, from, to) {
        const copied = list.filter((s) => ParamSpecs.isWithin(s.path, from))
            .map((s) => {
            const c = { ...s, path: `${to}${s.path.slice(from.length)}` };
            delete c.source;
            return c;
        });
        if (copied.length === 0) {
            return ParamSpecs.set(list, { path: to, type: ParamType.unknown });
        }
        return ParamSpecs.set(list, ...copied);
    }
    static get(list, path) {
        return list.find((s) => s.path === path);
    }
    static typeOf(value) {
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
    static fromValue(path, value, depth = 4) {
        const specs = [{ path: path, type: ParamSpecs.typeOf(value) }];
        if (depth > 0 && typeof value === 'object' && value !== null && !Array.isArray(value)) {
            for (const [key, child] of Object.entries(value)) {
                specs.push(...ParamSpecs.fromValue(`${path}.${key}`, child, depth - 1));
            }
        }
        return specs;
    }
    static formType(type) {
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
    static fromForm(form, prefix = '') {
        const specs = [];
        for (const field of form?.fields ?? []) {
            if (field.type === FormFieldType.info || field.key === '') {
                continue;
            }
            const spec = {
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
    static union(lists) {
        const merged = new Map();
        const seen = new Map();
        for (const list of lists) {
            for (const spec of list) {
                const known = merged.get(spec.path);
                seen.set(spec.path, (seen.get(spec.path) ?? 0) + 1);
                if (known === undefined) {
                    merged.set(spec.path, { ...spec });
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
        return [...merged.values()].map((spec) => {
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
        }).sort((a, b) => a.path.localeCompare(b.path));
    }
    static equals(a, b) {
        if (a.length !== b.length) {
            return false;
        }
        const key = (s) => `${s.path}|${s.type}|${s.partial === true ? 1 : 0}|${s.source ?? ''}`;
        const set = new Set(a.map(key));
        return b.every((s) => set.has(key(s)));
    }
}
//# sourceMappingURL=ParamSpecs.js.map