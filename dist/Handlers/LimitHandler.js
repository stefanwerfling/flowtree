import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, LimitFrom, SchemaLimitConfig } from '../Schemas/index.js';
import { ListParam } from './ListParam.js';
export class LimitHandler {
    static TYPE = 'Limit';
    type = LimitHandler.TYPE;
    version = 1;
    category = 'list';
    configSchema = SchemaLimitConfig;
    configHints = [
        { path: 'field', label: 'List', widget: ConfigWidget.path },
        { path: 'count', label: 'Keep' },
        { path: 'from', label: 'From' },
        { path: 'target', label: 'Result to', widget: ConfigWidget.path }
    ];
    docs = [
        'Keeps the first (or last) elements of a list, e.g. the 10 biggest orders after a *Sort*.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        return ListParam.specs(input, config, `${config.from === LimitFrom.last ? 'Last' : 'First'} ${config.count} of ${config.field}`);
    }
    compile(config) {
        ListParam.check({ field: config.field, target: config.target }, Number.isInteger(config.count) && config.count >= 0 ? [] : ['count: an integer >= 0']);
        return config;
    }
    run(_ctx, params, config) {
        const list = ListParam.get(params, config.field, this.type);
        const result = config.from === LimitFrom.last ? list.slice(Math.max(0, list.length - config.count)) : list.slice(0, config.count);
        return Step.next(Ports.ACTION, ListParam.put(params, config, result));
    }
}
//# sourceMappingURL=LimitHandler.js.map