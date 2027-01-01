// New: data entry Fields (E2 of docs/entries-roadmap.md)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type FieldsConfig, type ParamSpec, SchemaFieldsConfig} from '../Schemas/index.js';
import {ListParam} from './ListParam.js';

/**
 * Fields - renames, removes and keeps params, in this order (like Edit Fields of n8n).
 */
export class FieldsHandler implements EntryHandler<FieldsConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Fields';

    public readonly type = FieldsHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaFieldsConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'rename', label: 'Rename', widget: ConfigWidget.renameMap},
        {path: 'remove', label: 'Remove', widget: ConfigWidget.paths},
        {path: 'keep', label: 'Keep only', widget: ConfigWidget.paths}
    ];
    public readonly docs = [
        'Renames, removes and keeps params, in this order.',
        '',
        '*Keep only* drops every param that is not listed (after renaming). **Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: FieldsConfig, input: readonly ParamSpec[]): ParamSpec[] {
        let specs = [...input];

        for (const [from, to] of Object.entries(config.rename ?? {})) {
            specs = ParamSpecs.rename(specs, from, to);
        }

        specs = ParamSpecs.remove(specs, ...config.remove ?? []);

        return config.keep === undefined || config.keep.length === 0 ? specs :
            specs.filter((s: ParamSpec): boolean => config.keep!.some((k: string): boolean => ParamSpecs.isWithin(s.path, k) || ParamSpecs.isWithin(k, s.path)));
    }

    public compile(config: FieldsConfig): FieldsConfig {
        const paths: Record<string, string> = {};

        for (const [from, to] of Object.entries(config.rename ?? {})) {
            paths[`rename.${from}`] = from;
            paths[`rename.${from} to`] = to;
        }

        (config.remove ?? []).forEach((p: string, i: number): void => {
            paths[`remove[${i}]`] = p;
        });
        (config.keep ?? []).forEach((p: string, i: number): void => {
            paths[`keep[${i}]`] = p;
        });

        ListParam.check(paths);

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: FieldsConfig): StepResult {
        let result: Params = params;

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
            let kept: Params = {};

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