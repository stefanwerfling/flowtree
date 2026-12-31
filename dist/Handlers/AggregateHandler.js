import { SchemaAggregateConfig, ParamType, ConfigWidget } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class AggregateHandler {
    type = 'Aggregate';
    version = 1;
    category = 'data';
    configSchema = SchemaAggregateConfig;
    configHints = [
        { path: 'field', label: 'Value to collect', widget: ConfigWidget.path },
        { path: 'as', label: 'List name' }
    ];
    docs = [
        'Collects a value of the tokens of a *Split* into a list once all elements are done.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        const path = config.as ?? config.field;
        return path === undefined || path === '' ? [...input] : ParamSpecs.set(input, { path: path, type: ParamType.array, description: `Values of ${config.field}` });
    }
    run(_ctx, params, config) {
        return Step.next(Ports.ACTION, { ...params, [config.as ?? config.field]: [ParamPath.get(params, config.field)] });
    }
    join(view, config) {
        if (view.count === null || view.received < view.count) {
            return { kind: 'wait' };
        }
        const sorted = [...view.arrived].sort((a, b) => a.index - b.index);
        return {
            kind: 'emit',
            port: Ports.ACTION,
            params: { ...sorted[0].params, [config.as ?? config.field]: sorted.map((a) => ParamPath.get(a.params, config.field)) },
            rest: 'cancel'
        };
    }
}
//# sourceMappingURL=AggregateHandler.js.map