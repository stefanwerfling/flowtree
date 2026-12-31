import { JoinMerge, JoinMode, JoinRest, SchemaJoinConfig, ParamType, ConfigWidget } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class JoinHandler {
    type = 'Join';
    version = 1;
    category = 'flow';
    configSchema = SchemaJoinConfig;
    configHints = [
        { path: 'mode', label: 'Wait for' },
        { path: 'count', label: 'Number of tokens' },
        { path: 'merge', label: 'Merge' },
        { path: 'key', label: 'List name' },
        { path: 'timeout', label: 'Give up after', widget: ConfigWidget.milliseconds },
        { path: 'rest', label: 'Late tokens' }
    ];
    docs = [
        'Waits for parallel tokens and continues with one.',
        '',
        '*all*: every incoming connection, *any*: the first, *count*: a number of tokens. The params are merged; with an array merge they are collected in *List name*.',
        '',
        '**Ports:** `action`, `timeout` (with *Give up after*).'
    ].join('\n');
    static merge(arrived, merge, key) {
        if (arrived.length === 0) {
            return {};
        }
        if (merge === JoinMerge.first) {
            return arrived[0].params;
        }
        const sorted = [...arrived].sort((a, b) => a.index - b.index);
        if (merge === JoinMerge.object) {
            return Object.assign({}, ...sorted.map((a) => a.params));
        }
        return { ...sorted[0].params, [key]: sorted.map((a) => a.params) };
    }
    outputs(config) {
        return config.timeout === undefined ? [{ name: Ports.ACTION }] : [{ name: Ports.ACTION }, { name: Ports.TIMEOUT }];
    }
    params(config, input) {
        if ((config.merge ?? JoinMerge.array) !== JoinMerge.array) {
            return [...input];
        }
        return ParamSpecs.set(input, { path: config.key ?? 'items', type: ParamType.array, description: 'Params of the joined tokens' });
    }
    compile(config) {
        if (config.mode === JoinMode.count && (config.count === undefined || !Number.isInteger(config.count) || config.count < 1)) {
            throw new Error('count: expected an integer >= 1 for mode count');
        }
        return config;
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
    join(view, config) {
        const rest = config.rest ?? JoinRest.cancel;
        const emit = (port) => ({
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
        return { kind: 'wait', deadline: config.timeout === undefined ? null : view.now + config.timeout };
    }
}
//# sourceMappingURL=JoinHandler.js.map