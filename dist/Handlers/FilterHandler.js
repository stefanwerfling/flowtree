import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, ParamType, SchemaFilterConfig } from '../Schemas/index.js';
import { ConditionHandler } from './ConditionHandler.js';
import { ListParam } from './ListParam.js';
export class FilterHandler {
    static TYPE = 'Filter';
    type = FilterHandler.TYPE;
    version = 1;
    category = 'list';
    configSchema = SchemaFilterConfig;
    configHints = [
        { path: 'field', label: 'List', widget: ConfigWidget.path },
        { path: 'as', label: 'Name of the element' },
        { path: 'match', label: 'Keep when' },
        { path: 'rules', label: 'Rules' },
        { path: 'target', label: 'Kept elements to', widget: ConfigWidget.path },
        { path: 'removed', label: 'Removed elements to', widget: ConfigWidget.path }
    ];
    docs = [
        'Keeps the elements of a list that match the rules.',
        '',
        'In the rules the element is `item` and its position `itemIndex`, e.g. `item.total` *is greater than* `100`.',
        '',
        '**Ports:** `action` with the kept elements (at the list or the target); the removed ones optionally at their own path.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        let specs = ListParam.specs(input, config, `Kept elements of ${config.field}`);
        if (config.removed !== undefined && config.removed !== '') {
            specs = ParamSpecs.set(specs, { path: config.removed, type: ParamType.array, description: `Removed elements of ${config.field}` });
        }
        return specs;
    }
    compile(config) {
        const issues = [];
        try {
            new ConditionHandler().compile({ match: config.match, rules: config.rules });
        }
        catch (e) {
            issues.push(e instanceof Error ? e.message : String(e));
        }
        if (config.as !== undefined && !/^[A-Za-z_$][\w$]*$/u.test(config.as)) {
            issues.push('as: a name of letters, digits and _');
        }
        ListParam.check({ field: config.field, target: config.target, removed: config.removed }, issues);
        return config;
    }
    run(_ctx, params, config) {
        const as = config.as ?? 'item';
        const kept = [];
        const removed = [];
        ListParam.get(params, config.field, this.type).forEach((item, index) => {
            const scope = { ...params, [as]: item, [`${as}Index`]: index };
            (ConditionHandler.group(scope, config.match, config.rules) ? kept : removed).push(item);
        });
        let result = ListParam.put(params, config, kept);
        if (config.removed !== undefined && config.removed !== '') {
            result = ParamPath.set(result, config.removed, removed);
        }
        return Step.next(Ports.ACTION, result);
    }
}
//# sourceMappingURL=FilterHandler.js.map