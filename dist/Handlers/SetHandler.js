import { SchemaSetConfig, ConfigWidget } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class SetHandler {
    type = 'Set';
    version = 1;
    category = 'data';
    configSchema = SchemaSetConfig;
    configHints = [
        { path: 'values', label: 'Set values', widget: ConfigWidget.valueMap },
        { path: 'copy', label: 'Copy values', widget: ConfigWidget.copyMap },
        { path: 'remove', label: 'Remove', widget: ConfigWidget.paths },
        { path: 'keepOnly', label: 'Keep only', widget: ConfigWidget.paths }
    ];
    docs = [
        'Changes the params without code, in this order: *Keep only*, *Copy values*, *Set values*, *Remove*.',
        '',
        'Paths may be nested (`order.total`); missing parents are created.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        let result = config.keepOnly === undefined ? [...input] : ParamSpecs.keepOnly(input, config.keepOnly);
        for (const [target, source] of Object.entries(config.copy ?? {})) {
            const copied = ParamSpecs.copy(input, source, target).filter((s) => ParamSpecs.isWithin(s.path, target));
            result = ParamSpecs.set(result, ...copied);
        }
        for (const [target, value] of Object.entries(config.values ?? {})) {
            result = ParamSpecs.set(result, ...ParamSpecs.fromValue(target, value));
        }
        return ParamSpecs.remove(result, ...config.remove ?? []);
    }
    compile(config) {
        for (const path of [
            ...Object.keys(config.values ?? {}),
            ...Object.keys(config.copy ?? {}),
            ...Object.values(config.copy ?? {}),
            ...config.remove ?? []
        ]) {
            ParamPath.parse(path);
        }
        return config;
    }
    static _plans = new WeakMap();
    static _plan(config) {
        let plan = SetHandler._plans.get(config);
        if (plan === undefined) {
            plan = {
                copy: Object.entries(config.copy ?? {}).map(([t, src]) => [t, ParamPath.parse(t), src]),
                values: Object.entries(config.values ?? {}).map(([t, v]) => [t, ParamPath.parse(t), v])
            };
            SetHandler._plans.set(config, plan);
        }
        return plan;
    }
    run(_ctx, params, config) {
        let result = { ...params };
        if (config.keepOnly !== undefined) {
            const keep = {};
            for (const key of config.keepOnly) {
                if (Object.hasOwn(result, key)) {
                    keep[key] = result[key];
                }
            }
            result = keep;
        }
        const plan = SetHandler._plan(config);
        for (const [target, keys, source] of plan.copy) {
            const value = ParamPath.get(params, source);
            if (keys.length === 1) {
                result[keys[0]] = value;
            }
            else {
                result = ParamPath.set(result, target, value);
            }
        }
        for (const [target, keys, value] of plan.values) {
            if (keys.length === 1) {
                result[keys[0]] = value;
            }
            else {
                result = ParamPath.set(result, target, value);
            }
        }
        for (const path of config.remove ?? []) {
            result = ParamPath.remove(result, path);
        }
        return Step.next(Ports.ACTION, result);
    }
}
//# sourceMappingURL=SetHandler.js.map