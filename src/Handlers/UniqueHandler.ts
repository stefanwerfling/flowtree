// New: list entry Unique (E2 of docs/entries-roadmap.md)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type ParamSpec, SchemaUniqueConfig, type UniqueConfig} from '../Schemas/index.js';
import {ListParam} from './ListParam.js';

/**
 * Unique - removes duplicates from a list: elements with the same values at the paths (default the whole element,
 * objects compared by content); the first one is kept (or the last, in its place).
 */
export class UniqueHandler implements EntryHandler<UniqueConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Unique';

    public readonly type = UniqueHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'list';
    public readonly configSchema = SchemaUniqueConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'List', widget: ConfigWidget.path},
        {path: 'paths', label: 'Same when equal'},
        {path: 'keepLast', label: 'Keep the last one'},
        {path: 'target', label: 'Result to', widget: ConfigWidget.path}
    ];
    public readonly docs = [
        'Removes duplicates from a list.',
        '',
        'Two elements are the same when the values at the paths are equal (e.g. `email`); without paths the whole elements are compared.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: UniqueConfig, input: readonly ParamSpec[]): ParamSpec[] {
        return ListParam.specs(input, config, `${config.field} without duplicates`);
    }

    public compile(config: UniqueConfig): UniqueConfig {
        const paths: Record<string, string | undefined> = {field: config.field, target: config.target};

        (config.paths ?? []).forEach((path: string, i: number): void => {
            paths[`paths[${i}]`] = path;
        });

        ListParam.check(paths);

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: UniqueConfig): StepResult {
        const paths = (config.paths ?? []).filter((p: string): boolean => p !== '');
        const keyOf = (item: unknown): string => ListParam.key(paths.length === 0 ? item : paths.map((p: string): unknown => ParamPath.get(item, p)));
        const list = ListParam.get(params, config.field, this.type);
        const seen = new Map<string, number>();

        list.forEach((item: unknown, index: number): void => {
            const key = keyOf(item);

            if (!seen.has(key) || config.keepLast === true) {
                seen.set(key, index);
            }
        });

        const keep = new Set(seen.values());

        return Step.next(Ports.ACTION, ListParam.put(params, config, list.filter((_item: unknown, index: number): boolean => keep.has(index))));
    }

}