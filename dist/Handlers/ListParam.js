import { ParamPath } from '../Runtime/ParamPath.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamType } from '../Schemas/index.js';
export class ListParam {
    static get(params, field, type) {
        const value = ParamPath.get(params, field);
        if (value === undefined || value === null) {
            return [];
        }
        if (!Array.isArray(value)) {
            throw new Error(`${type}: param "${field}" is not a list`);
        }
        return value;
    }
    static put(params, config, list) {
        return ParamPath.set(params, ListParam.target(config), list);
    }
    static target(config) {
        return config.target === undefined || config.target === '' ? config.field : config.target;
    }
    static specs(input, config, description) {
        if (config.field === undefined || config.field === '') {
            return [...input];
        }
        const target = ListParam.target({ field: config.field, target: config.target });
        if (target === config.field) {
            return [...input];
        }
        const copied = ParamSpecs.copy(input, config.field, target).filter((s) => ParamSpecs.isWithin(s.path, target));
        return ParamSpecs.set(input, ...copied, { path: target, type: ParamType.array, description: description });
    }
    static check(paths, issues = []) {
        for (const [name, path] of Object.entries(paths)) {
            if (path !== undefined && path !== '') {
                try {
                    ParamPath.parse(path);
                }
                catch (e) {
                    issues.push(`${name}: ${e instanceof Error ? e.message : String(e)}`);
                }
            }
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
    }
    static key(value) {
        const norm = (v) => {
            if (Array.isArray(v)) {
                return v.map(norm);
            }
            if (v !== null && typeof v === 'object') {
                return Object.fromEntries(Object.keys(v).sort().map((k) => [k, norm(v[k])]));
            }
            return v;
        };
        return JSON.stringify(norm(value)) ?? 'undefined';
    }
}
//# sourceMappingURL=ListParam.js.map