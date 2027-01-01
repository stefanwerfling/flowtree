// New: flow entry MaxTry (E5 of docs/entries-roadmap.md; the max try entry of the PHP original)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type MaxTryConfig, type ParamSpec, ParamType, SchemaMaxTryConfig} from '../Schemas/index.js';

/**
 * MaxTry - counts the passes of a path per process (global data `maxtry.<name>`): the first `max` passes continue on
 * port action, the next one on port tryout. After tryout the count starts again unless `keep` is set.
 */
export class MaxTryHandler implements EntryHandler<MaxTryConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'MaxTry';

    /**
     * Prefix of the global data key.
     */
    public static readonly GLOBAL = 'maxtry.';

    public readonly type = MaxTryHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaMaxTryConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'max', label: 'Tries'},
        {path: 'name', label: 'Name'},
        {path: 'keep', label: 'Keep counting after tryout'},
        {path: 'target', label: 'Try number to', widget: ConfigWidget.path}
    ];
    public readonly docs = [
        'Limits a loop: the first *Tries* passes continue on `action`, the next one on `tryout`, e.g. three attempts to',
        'reach a server, then notify someone.',
        '',
        'The count is kept per process (*Name*, default this entry). After `tryout` it starts again, unless *Keep counting',
        'after tryout* is set. *Try number to* stores the number of the pass (1, 2, ...).',
        '',
        '**Ports:** `action`, `tryout`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}, {name: Ports.TRYOUT, label: 'Tries used up'}];
    }

    public params(config: MaxTryConfig, input: readonly ParamSpec[]): ParamSpec[] {
        if (config.target === undefined || config.target === '') {
            return [...input];
        }

        return ParamSpecs.set(input, {path: config.target, type: ParamType.number, description: 'Number of the try'});
    }

    public compile(config: MaxTryConfig): MaxTryConfig {
        const issues: string[] = [];

        if (!Number.isInteger(config.max) || config.max < 1) {
            issues.push('max: a whole number of at least 1');
        }

        if (config.name !== undefined && config.name !== '' && !(/^[\w.-]+$/u).test(config.name)) {
            issues.push('name: letters, digits, ".", "_" or "-"');
        }

        if (config.target !== undefined && config.target !== '') {
            try {
                ParamPath.parse(config.target);
            } catch (e) {
                issues.push(`target: ${e instanceof Error ? e.message : String(e)}`);
            }
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    public run(ctx: RunContext, params: Params, config: MaxTryConfig): StepResult {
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
        } else {
            ctx.global.delete(key);
        }

        return Step.next(Ports.TRYOUT, out);
    }

}