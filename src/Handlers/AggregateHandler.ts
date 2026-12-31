// New: basic entry Aggregate
import {type AggregateConfig, type JoinArrival, SchemaAggregateConfig, type ParamSpec, ParamType, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, JoinDecision, JoinView, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Aggregate - join of all tokens of a split that collects one field: params of the first token (split order) +
 * [as]: the values in split order. Port action.
 */
export class AggregateHandler implements EntryHandler<AggregateConfig> {

    public readonly type = 'Aggregate';
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaAggregateConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'Value to collect', widget: ConfigWidget.path},
        {path: 'as', label: 'List name'}
    ];
    public readonly docs = [
        'Collects a value of the tokens of a *Split* into a list once all elements are done.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    /**
     * The collected values under `as` (default the field).
     * @param {AggregateConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: AggregateConfig, input: readonly ParamSpec[]): ParamSpec[] {
        const path = config.as ?? config.field;

        return path === undefined || path === '' ? [...input] : ParamSpecs.set(input, {path: path, type: ParamType.array, description: `Values of ${config.field}`});
    }

    public run(_ctx: RunContext, params: Params, config: AggregateConfig): StepResult {
        return Step.next(Ports.ACTION, {...params, [config.as ?? config.field]: [ParamPath.get(params, config.field)]});
    }

    public join(view: JoinView, config: AggregateConfig): JoinDecision {
        if (view.count === null || view.received < view.count) {
            return {kind: 'wait'};
        }

        const sorted = [...view.arrived].sort((a: JoinArrival, b: JoinArrival): number => a.index - b.index);

        return {
            kind: 'emit',
            port: Ports.ACTION,
            params: {...sorted[0].params, [config.as ?? config.field]: sorted.map((a: JoinArrival): unknown => ParamPath.get(a.params, config.field))},
            rest: 'cancel'
        };
    }

}