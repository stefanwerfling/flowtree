// New: list entry Limit (E2 of docs/entries-roadmap.md)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, LimitFrom, type LimitConfig, type ParamSpec, SchemaLimitConfig} from '../Schemas/index.js';
import {ListParam} from './ListParam.js';

/**
 * Limit - keeps the first or last n elements of a list.
 */
export class LimitHandler implements EntryHandler<LimitConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Limit';

    public readonly type = LimitHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'list';
    public readonly configSchema = SchemaLimitConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'List', widget: ConfigWidget.path},
        {path: 'count', label: 'Keep'},
        {path: 'from', label: 'From'},
        {path: 'target', label: 'Result to', widget: ConfigWidget.path}
    ];
    public readonly docs = [
        'Keeps the first (or last) elements of a list, e.g. the 10 biggest orders after a *Sort*.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: LimitConfig, input: readonly ParamSpec[]): ParamSpec[] {
        return ListParam.specs(input, config, `${config.from === LimitFrom.last ? 'Last' : 'First'} ${config.count} of ${config.field}`);
    }

    public compile(config: LimitConfig): LimitConfig {
        ListParam.check({field: config.field, target: config.target}, Number.isInteger(config.count) && config.count >= 0 ? [] : ['count: an integer >= 0']);

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: LimitConfig): StepResult {
        const list = ListParam.get(params, config.field, this.type);
        const result = config.from === LimitFrom.last ? list.slice(Math.max(0, list.length - config.count)) : list.slice(0, config.count);

        return Step.next(Ports.ACTION, ListParam.put(params, config, result));
    }

}