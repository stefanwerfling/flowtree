import { ParamPath } from '../Runtime/ParamPath.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, GlobalDataMode, ParamType, SchemaGlobalDataConfig } from '../Schemas/index.js';
export class GlobalDataHandler {
    static TYPE = 'GlobalData';
    static GLOBAL = 'data.';
    type = GlobalDataHandler.TYPE;
    version = 1;
    category = 'data';
    configSchema = SchemaGlobalDataConfig;
    configHints = [
        { path: 'mode', label: 'Mode' },
        { path: 'values', label: 'Global key and param', widget: ConfigWidget.copyMap }
    ];
    docs = [
        'Keeps values in the process, for all branches and loop passes: *set* copies a param under a global key,',
        '*get* copies it back into a param, *delete* removes the keys.',
        '',
        'Example: *set* `customer` ← `order.customer` before a Split, *get* `customer` → `customer` after it.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        if (config.mode !== GlobalDataMode.get) {
            return [...input];
        }
        return ParamSpecs.set(input, ...Object.entries(config.values).map(([key, path]) => ({ path: path, type: ParamType.unknown, description: `Global ${key}` })));
    }
    compile(config) {
        const issues = [];
        if (Object.keys(config.values).length === 0) {
            issues.push('values: at least one key');
        }
        for (const [key, path] of Object.entries(config.values)) {
            if (!/^[\w.-]+$/u.test(key)) {
                issues.push(`values: key "${key}": letters, digits, ".", "_" or "-"`);
            }
            if (config.mode !== GlobalDataMode.delete) {
                try {
                    ParamPath.parse(path);
                }
                catch (e) {
                    issues.push(`values: ${key}: ${e instanceof Error ? e.message : String(e)}`);
                }
            }
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    run(ctx, params, config) {
        let result = params;
        for (const [key, path] of Object.entries(config.values)) {
            const global = `${GlobalDataHandler.GLOBAL}${key}`;
            switch (config.mode) {
                case GlobalDataMode.set: {
                    const value = ParamPath.get(params, path);
                    if (value === undefined) {
                        ctx.global.delete(global);
                    }
                    else {
                        ctx.global.set(global, structuredClone(value));
                    }
                    break;
                }
                case GlobalDataMode.get:
                    result = ctx.global.has(global) ? ParamPath.set(result, path, structuredClone(ctx.global.get(global))) : ParamPath.remove(result, path);
                    break;
                case GlobalDataMode.delete:
                    ctx.global.delete(global);
                    break;
            }
        }
        return Step.next(Ports.ACTION, result);
    }
}
//# sourceMappingURL=GlobalDataHandler.js.map