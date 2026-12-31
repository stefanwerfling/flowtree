// New: basic entry Set (params mapping, A5)
import {SchemaSetConfig, type SetConfig, type ParamSpec, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Parsed config of Set.
 */
type SetPlan = {
    copy: [string, readonly string[], string][];
    values: [string, readonly string[], unknown][];
};

/**
 * Set - changes params by path, in this order: keepOnly, copy (target <- source), values, remove. No code.
 */
export class SetHandler implements EntryHandler<SetConfig> {

    public readonly type = 'Set';
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaSetConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'values', label: 'Set values', widget: ConfigWidget.valueMap},
        {path: 'copy', label: 'Copy values', widget: ConfigWidget.copyMap},
        {path: 'remove', label: 'Remove', widget: ConfigWidget.paths},
        {path: 'keepOnly', label: 'Keep only', widget: ConfigWidget.paths}
    ];
    public readonly docs = [
        'Changes the params without code, in this order: *Keep only*, *Copy values*, *Set values*, *Remove*.',
        '',
        'Paths may be nested (`order.total`); missing parents are created.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    /**
     * keepOnly, copy, values, remove - in the order of run().
     * @param {SetConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: SetConfig, input: readonly ParamSpec[]): ParamSpec[] {
        let result = config.keepOnly === undefined ? [...input] : ParamSpecs.keepOnly(input, config.keepOnly);

        for (const [target, source] of Object.entries(config.copy ?? {})) {
            const copied = ParamSpecs.copy(input, source, target).filter((s: ParamSpec): boolean => ParamSpecs.isWithin(s.path, target));

            result = ParamSpecs.set(result, ...copied);
        }

        for (const [target, value] of Object.entries(config.values ?? {})) {
            result = ParamSpecs.set(result, ...ParamSpecs.fromValue(target, value));
        }

        return ParamSpecs.remove(result, ...config.remove ?? []);
    }

    public compile(config: SetConfig): SetConfig {
        // parse all paths once (throws on forbidden keys -> compile error)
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

    /**
     * Parsed copy / values per config object (configs do not change after compile).
     */
    protected static readonly _plans: WeakMap<SetConfig, SetPlan> = new WeakMap<SetConfig, SetPlan>();

    /**
     * Plan of a config.
     * @param {SetConfig} config
     * @returns {SetPlan}
     */
    protected static _plan(config: SetConfig): SetPlan {
        let plan = SetHandler._plans.get(config);

        if (plan === undefined) {
            plan = {
                copy: Object.entries(config.copy ?? {}).map(([t, src]: [string, string]): [string, readonly string[], string] => [t, ParamPath.parse(t), src]),
                values: Object.entries(config.values ?? {}).map(([t, v]: [string, unknown]): [string, readonly string[], unknown] => [t, ParamPath.parse(t), v])
            };
            SetHandler._plans.set(config, plan);
        }

        return plan;
    }

    public run(_ctx: RunContext, params: Params, config: SetConfig): StepResult {
        let result: Record<string, unknown> = {...params};

        if (config.keepOnly !== undefined) {
            const keep: Record<string, unknown> = {};

            for (const key of config.keepOnly) {
                if (Object.hasOwn(result, key)) {
                    keep[key] = result[key];
                }
            }

            result = keep;
        }

        const plan = SetHandler._plan(config);

        // result is already a copy: top-level keys are assigned, nested paths copy their branch
        for (const [target, keys, source] of plan.copy) {
            const value = ParamPath.get(params, source);

            if (keys.length === 1) {
                result[keys[0]] = value;
            } else {
                result = ParamPath.set(result, target, value);
            }
        }

        for (const [target, keys, value] of plan.values) {
            if (keys.length === 1) {
                result[keys[0]] = value;
            } else {
                result = ParamPath.set(result, target, value);
            }
        }

        for (const path of config.remove ?? []) {
            result = ParamPath.remove(result, path);
        }

        return Step.next(Ports.ACTION, result);
    }

}