// New: flow entry Counter (E2 of docs/entries-roadmap.md; the counter entry of format 1)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type CounterConfig, type ParamSpec, ParamType, SchemaCounterConfig} from '../Schemas/index.js';

/**
 * Counter - a number kept in the global data of the process (`counter.<name>`): every run adds the step (or resets
 * it to start) and passes the new value on, e.g. for loops with a Condition. Counters across processes are an
 * entry of the host (flowtree-node).
 */
export class CounterHandler implements EntryHandler<CounterConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Counter';

    /**
     * Prefix in the global data.
     */
    public static readonly GLOBAL = 'counter.';

    public readonly type = CounterHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaCounterConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'name', label: 'Name'},
        {path: 'step', label: 'Add'},
        {path: 'start', label: 'Start value'},
        {path: 'reset', label: 'Reset'},
        {path: 'target', label: 'Value to', widget: ConfigWidget.path}
    ];
    public readonly docs = [
        'Counts in the process: every run adds *Add* (default 1) and passes the value on, e.g. `tries`.',
        '',
        'With *Reset* the counter goes back to the start value. Followed by a *Condition* it limits a loop (`tries` *is greater than* `3`).',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: CounterConfig, input: readonly ParamSpec[]): ParamSpec[] {
        const target = config.target ?? config.name;

        return target === undefined || target === '' ? [...input] : ParamSpecs.set(input, {path: target, type: ParamType.number, description: `Counter ${config.name}`});
    }

    public compile(config: CounterConfig): CounterConfig {
        const issues: string[] = [];

        if (!/^[\w.-]+$/u.test(config.name)) {
            issues.push('name: letters, digits, ".", "_" or "-"');
        }

        for (const [key, value] of [['step', config.step], ['start', config.start]] as const) {
            if (value !== undefined && !Number.isFinite(value)) {
                issues.push(`${key}: a number`);
            }
        }

        try {
            ParamPath.parse(config.target ?? config.name);
        } catch (e) {
            issues.push(`target: ${e instanceof Error ? e.message : String(e)}`);
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    public run(ctx: RunContext, params: Params, config: CounterConfig): StepResult {
        const key = `${CounterHandler.GLOBAL}${config.name}`;
        const start = config.start ?? 0;
        const before = ctx.global.get(key);
        const value = config.reset === true ? start : (typeof before === 'number' ? before : start) + (config.step ?? 1);

        ctx.global.set(key, value);

        return Step.next(Ports.ACTION, ParamPath.set(params, config.target ?? config.name, value));
    }

}