// New: basic entry Aggregate
import {type AggregateConfig, type JoinArrival, SchemaAggregateConfig} from '../Schemas/index.js';
import type {EntryHandler, JoinDecision, JoinView, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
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

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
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