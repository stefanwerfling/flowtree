import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, SchemaFieldsConfig } from '../Schemas/index.js';
import { ListParam } from './ListParam.js';
export class FieldsHandler {
    static TYPE = 'Fields';
    type = FieldsHandler.TYPE;
    version = 1;
    category = 'data';
    configSchema = SchemaFieldsConfig;
    configHints = [
        { path: 'rename', label: 'Rename', widget: ConfigWidget.renameMap },
        { path: 'remove', label: 'Remove', widget: ConfigWidget.paths },
        { path: 'keep', label: 'Keep only', widget: ConfigWidget.paths }
    ];
    docs = [
        'Renames, removes and keeps params, in this order.',
        '',
        '*Keep only* drops every param that is not listed (after renaming). **Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        let specs = [...input];
        for (const [from, to] of Object.entries(config.rename ?? {})) {
            specs = ParamSpecs.rename(specs, from, to);
        }
        specs = ParamSpecs.remove(specs, ...config.remove ?? []);
        return config.keep === undefined || config.keep.length === 0 ? specs :
            specs.filter((s) => config.keep.some((k) => ParamSpecs.isWithin(s.path, k) || ParamSpecs.isWithin(k, s.path)));
    }
    compile(config) {
        const paths = {};
        for (const [from, to] of Object.entries(config.rename ?? {})) {
            paths[`rename.${from}`] = from;
            paths[`rename.${from} to`] = to;
        }
        (config.remove ?? []).forEach((p, i) => {
            paths[`remove[${i}]`] = p;
        });
        (config.keep ?? []).forEach((p, i) => {
            paths[`keep[${i}]`] = p;
        });
        ListParam.check(paths);
        return config;
    }
    run(_ctx, params, config) {
        let result = params;
        for (const [from, to] of Object.entries(config.rename ?? {})) {
            if (ParamPath.has(result, from)) {
                const value = ParamPath.get(result, from);
                result = ParamPath.set(ParamPath.remove(result, from), to, value);
            }
        }
        for (const path of config.remove ?? []) {
            result = ParamPath.remove(result, path);
        }
        if (config.keep !== undefined && config.keep.length > 0) {
            let kept = {};
            for (const path of config.keep) {
                if (ParamPath.has(result, path)) {
                    kept = ParamPath.set(kept, path, ParamPath.get(result, path));
                }
            }
            result = kept;
        }
        return Step.next(Ports.ACTION, result);
    }
}
//# sourceMappingURL=FieldsHandler.js.map