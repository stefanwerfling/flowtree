// New: basic entry Join
import {type JoinArrival, type JoinConfig, JoinMerge, JoinMode, JoinRest, SchemaJoinConfig, type ParamSpec, ParamType, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, JoinDecision, JoinView, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Join - collects the tokens of a split (innermost scope) and emits one token on port action:
 * all (every token of the split), any (the first), count (after n). With timeout (ms after the first arrival) it emits
 * what arrived on port timeout. merge: array (params of the first + [key]: all params in split order), object (all
 * params merged in split order), first (params of the first arrival). rest: cancel or continue the other tokens (A1).
 */
export class JoinHandler implements EntryHandler<JoinConfig> {

    public readonly type = 'Join';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaJoinConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'mode', label: 'Wait for'},
        {path: 'count', label: 'Number of tokens'},
        {path: 'merge', label: 'Merge'},
        {path: 'key', label: 'List name'},
        {path: 'timeout', label: 'Give up after', widget: ConfigWidget.milliseconds},
        {path: 'rest', label: 'Late tokens'}
    ];
    public readonly docs = [
        'Waits for parallel tokens and continues with one.',
        '',
        '*all*: every incoming connection, *any*: the first, *count*: a number of tokens. The params are merged; with an array merge they are collected in *List name*.',
        '',
        '**Ports:** `action`, `timeout` (with *Give up after*).'
    ].join('\n');

    /**
     * Merge arrived params.
     * @param {JoinArrival[]} arrived
     * @param {JoinMerge} merge
     * @param {string} key
     * @returns {Params}
     */
    public static merge(arrived: readonly JoinArrival[], merge: JoinMerge, key: string): Params {
        if (arrived.length === 0) {
            return {};
        }

        if (merge === JoinMerge.first) {
            return arrived[0].params;
        }

        const sorted = [...arrived].sort((a: JoinArrival, b: JoinArrival): number => a.index - b.index);

        if (merge === JoinMerge.object) {
            return Object.assign({}, ...sorted.map((a: JoinArrival): Params => a.params)) as Params;
        }

        return {...sorted[0].params, [key]: sorted.map((a: JoinArrival): Params => a.params)};
    }

    public outputs(config: JoinConfig): readonly PortDefinition[] {
        return config.timeout === undefined ? [{name: Ports.ACTION}] : [{name: Ports.ACTION}, {name: Ports.TIMEOUT}];
    }

    /**
     * Merge array: the params of all tokens under `key`; object / first: the params of the tokens.
     * @param {JoinConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: JoinConfig, input: readonly ParamSpec[]): ParamSpec[] {
        if ((config.merge ?? JoinMerge.array) !== JoinMerge.array) {
            return [...input];
        }

        return ParamSpecs.set(input, {path: config.key ?? 'items', type: ParamType.array, description: 'Params of the joined tokens'});
    }

    public compile(config: JoinConfig): JoinConfig {
        if (config.mode === JoinMode.count && (config.count === undefined || !Number.isInteger(config.count) || config.count < 1)) {
            throw new Error('count: expected an integer >= 1 for mode count');
        }

        return config;
    }

    /**
     * A token placed directly on the join (retry, moveTo) passes.
     * @param {RunContext} _ctx
     * @param {Params} params
     * @returns {StepResult}
     */
    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

    public join(view: JoinView, config: JoinConfig): JoinDecision {
        const rest = config.rest ?? JoinRest.cancel;
        const emit = (port: string): JoinDecision => ({
            kind: 'emit',
            port: port,
            params: JoinHandler.merge(view.arrived, config.merge ?? JoinMerge.array, config.key ?? 'items'),
            rest: rest
        });

        if (view.timedOut) {
            return emit(Ports.TIMEOUT);
        }

        switch (config.mode ?? JoinMode.all) {
            case JoinMode.any:
                return emit(Ports.ACTION);

            case JoinMode.count:
                if (view.arrived.length >= (config.count ?? 1)) {
                    return emit(Ports.ACTION);
                }

                break;

            default:
                if (view.count !== null && view.received >= view.count) {
                    return emit(Ports.ACTION);
                }
        }

        return {kind: 'wait', deadline: config.timeout === undefined ? null : view.now + config.timeout};
    }

}