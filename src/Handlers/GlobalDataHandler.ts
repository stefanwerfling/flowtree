// New: data entry GlobalData (E6 of docs/entries-roadmap.md; the global data entry of the PHP original)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type GlobalDataConfig, GlobalDataMode, type ParamSpec, ParamType, SchemaGlobalDataConfig} from '../Schemas/index.js';

/**
 * GlobalData - values kept in the global data of the process (`data.<key>`), shared by all tokens, branches and
 * loop passes of the process: set copies params into it, get copies them back into the params, delete removes them.
 */
export class GlobalDataHandler implements EntryHandler<GlobalDataConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'GlobalData';

    /**
     * Prefix in the global data.
     */
    public static readonly GLOBAL = 'data.';

    public readonly type = GlobalDataHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaGlobalDataConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'mode', label: 'Mode'},
        {path: 'values', label: 'Global key and param', widget: ConfigWidget.copyMap}
    ];
    public readonly docs = [
        'Keeps values in the process, for all branches and loop passes: *set* copies a param under a global key,',
        '*get* copies it back into a param, *delete* removes the keys.',
        '',
        'Example: *set* `customer` ← `order.customer` before a Split, *get* `customer` → `customer` after it.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: GlobalDataConfig, input: readonly ParamSpec[]): ParamSpec[] {
        if (config.mode !== GlobalDataMode.get) {
            return [...input];
        }

        return ParamSpecs.set(input, ...Object.entries(config.values).map(([key, path]): ParamSpec => ({path: path, type: ParamType.unknown, description: `Global ${key}`})));
    }

    public compile(config: GlobalDataConfig): GlobalDataConfig {
        const issues: string[] = [];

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
                } catch (e) {
                    issues.push(`values: ${key}: ${e instanceof Error ? e.message : String(e)}`);
                }
            }
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    public run(ctx: RunContext, params: Params, config: GlobalDataConfig): StepResult {
        let result: Params = params;

        for (const [key, path] of Object.entries(config.values)) {
            const global = `${GlobalDataHandler.GLOBAL}${key}`;

            switch (config.mode) {
                case GlobalDataMode.set: {
                    const value = ParamPath.get(params, path);

                    if (value === undefined) {
                        ctx.global.delete(global);
                    } else {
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