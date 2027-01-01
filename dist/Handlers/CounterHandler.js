import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, ParamType, SchemaCounterConfig } from '../Schemas/index.js';
export class CounterHandler {
    static TYPE = 'Counter';
    static GLOBAL = 'counter.';
    type = CounterHandler.TYPE;
    version = 1;
    category = 'flow';
    configSchema = SchemaCounterConfig;
    configHints = [
        { path: 'name', label: 'Name' },
        { path: 'step', label: 'Add' },
        { path: 'start', label: 'Start value' },
        { path: 'reset', label: 'Reset' },
        { path: 'target', label: 'Value to', widget: ConfigWidget.path }
    ];
    docs = [
        'Counts in the process: every run adds *Add* (default 1) and passes the value on, e.g. `tries`.',
        '',
        'With *Reset* the counter goes back to the start value. Followed by a *Condition* it limits a loop (`tries` *is greater than* `3`).',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        const target = config.target ?? config.name;
        return target === undefined || target === '' ? [...input] : ParamSpecs.set(input, { path: target, type: ParamType.number, description: `Counter ${config.name}` });
    }
    compile(config) {
        const issues = [];
        if (!/^[\w.-]+$/u.test(config.name)) {
            issues.push('name: letters, digits, ".", "_" or "-"');
        }
        for (const [key, value] of [['step', config.step], ['start', config.start]]) {
            if (value !== undefined && !Number.isFinite(value)) {
                issues.push(`${key}: a number`);
            }
        }
        try {
            ParamPath.parse(config.target ?? config.name);
        }
        catch (e) {
            issues.push(`target: ${e instanceof Error ? e.message : String(e)}`);
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    run(ctx, params, config) {
        const key = `${CounterHandler.GLOBAL}${config.name}`;
        const start = config.start ?? 0;
        const before = ctx.global.get(key);
        const value = config.reset === true ? start : (typeof before === 'number' ? before : start) + (config.step ?? 1);
        ctx.global.set(key, value);
        return Step.next(Ports.ACTION, ParamPath.set(params, config.target ?? config.name, value));
    }
}
//# sourceMappingURL=CounterHandler.js.map