import { ParamPath } from '../Runtime/ParamPath.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, ParamType, SchemaMaxTryConfig } from '../Schemas/index.js';
export class MaxTryHandler {
    static TYPE = 'MaxTry';
    static GLOBAL = 'maxtry.';
    type = MaxTryHandler.TYPE;
    version = 1;
    category = 'flow';
    configSchema = SchemaMaxTryConfig;
    configHints = [
        { path: 'max', label: 'Tries' },
        { path: 'name', label: 'Name' },
        { path: 'keep', label: 'Keep counting after tryout' },
        { path: 'target', label: 'Try number to', widget: ConfigWidget.path }
    ];
    docs = [
        'Limits a loop: the first *Tries* passes continue on `action`, the next one on `tryout`, e.g. three attempts to',
        'reach a server, then notify someone.',
        '',
        'The count is kept per process (*Name*, default this entry). After `tryout` it starts again, unless *Keep counting',
        'after tryout* is set. *Try number to* stores the number of the pass (1, 2, ...).',
        '',
        '**Ports:** `action`, `tryout`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }, { name: Ports.TRYOUT, label: 'Tries used up' }];
    }
    params(config, input) {
        if (config.target === undefined || config.target === '') {
            return [...input];
        }
        return ParamSpecs.set(input, { path: config.target, type: ParamType.number, description: 'Number of the try' });
    }
    compile(config) {
        const issues = [];
        if (!Number.isInteger(config.max) || config.max < 1) {
            issues.push('max: a whole number of at least 1');
        }
        if (config.name !== undefined && config.name !== '' && !(/^[\w.-]+$/u).test(config.name)) {
            issues.push('name: letters, digits, ".", "_" or "-"');
        }
        if (config.target !== undefined && config.target !== '') {
            try {
                ParamPath.parse(config.target);
            }
            catch (e) {
                issues.push(`target: ${e instanceof Error ? e.message : String(e)}`);
            }
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    run(ctx, params, config) {
        const key = `${MaxTryHandler.GLOBAL}${config.name === undefined || config.name === '' ? ctx.entry.id : config.name}`;
        const before = ctx.global.get(key);
        const count = (typeof before === 'number' ? before : 0) + 1;
        const out = config.target === undefined || config.target === '' ? params : ParamPath.set(params, config.target, count);
        if (count <= config.max) {
            ctx.global.set(key, count);
            return Step.next(Ports.ACTION, out);
        }
        if (config.keep === true) {
            ctx.global.set(key, count);
        }
        else {
            ctx.global.delete(key);
        }
        return Step.next(Ports.TRYOUT, out);
    }
}
//# sourceMappingURL=MaxTryHandler.js.map