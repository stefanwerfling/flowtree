// New: list entry Filter (E2 of docs/entries-roadmap.md)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type FilterConfig, type ParamSpec, ParamType, SchemaFilterConfig} from '../Schemas/index.js';
import {ConditionHandler} from './ConditionHandler.js';
import {ListParam} from './ListParam.js';

/**
 * Filter - keeps the elements of a list that match rules like a Condition; in the rules the element is `item`
 * (config as) and its index `itemIndex`. Port action; the removed elements optionally at their own path.
 */
export class FilterHandler implements EntryHandler<FilterConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Filter';

    public readonly type = FilterHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'list';
    public readonly configSchema = SchemaFilterConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'List', widget: ConfigWidget.path},
        {path: 'as', label: 'Name of the element'},
        {path: 'match', label: 'Keep when'},
        {path: 'rules', label: 'Rules'},
        {path: 'target', label: 'Kept elements to', widget: ConfigWidget.path},
        {path: 'removed', label: 'Removed elements to', widget: ConfigWidget.path}
    ];
    public readonly docs = [
        'Keeps the elements of a list that match the rules.',
        '',
        'In the rules the element is `item` and its position `itemIndex`, e.g. `item.total` *is greater than* `100`.',
        '',
        '**Ports:** `action` with the kept elements (at the list or the target); the removed ones optionally at their own path.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: FilterConfig, input: readonly ParamSpec[]): ParamSpec[] {
        let specs = ListParam.specs(input, config, `Kept elements of ${config.field}`);

        if (config.removed !== undefined && config.removed !== '') {
            specs = ParamSpecs.set(specs, {path: config.removed, type: ParamType.array, description: `Removed elements of ${config.field}`});
        }

        return specs;
    }

    public compile(config: FilterConfig): FilterConfig {
        const issues: string[] = [];

        try {
            new ConditionHandler().compile({match: config.match, rules: config.rules});
        } catch (e) {
            issues.push(e instanceof Error ? e.message : String(e));
        }

        if (config.as !== undefined && !/^[A-Za-z_$][\w$]*$/u.test(config.as)) {
            issues.push('as: a name of letters, digits and _');
        }

        ListParam.check({field: config.field, target: config.target, removed: config.removed}, issues);

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: FilterConfig): StepResult {
        const as = config.as ?? 'item';
        const kept: unknown[] = [];
        const removed: unknown[] = [];

        ListParam.get(params, config.field, this.type).forEach((item: unknown, index: number): void => {
            const scope = {...params, [as]: item, [`${as}Index`]: index};

            (ConditionHandler.group(scope, config.match, config.rules) ? kept : removed).push(item);
        });

        let result = ListParam.put(params, config, kept);

        if (config.removed !== undefined && config.removed !== '') {
            result = ParamPath.set(result, config.removed, removed);
        }

        return Step.next(Ports.ACTION, result);
    }

}