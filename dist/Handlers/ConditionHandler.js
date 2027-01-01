import { ConditionMatch, ConfigWidget, SchemaConditionConfig } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { Compare } from './Compare.js';
export class ConditionHandler {
    type = 'Condition';
    version = 1;
    category = 'flow';
    configSchema = SchemaConditionConfig;
    configHints = [
        { path: 'field', label: 'Value', widget: ConfigWidget.path },
        { path: 'op', label: 'Operator' },
        { path: 'value', label: 'Compare with' },
        { path: 'valueFrom', label: 'Compare with the value of', widget: ConfigWidget.path },
        { path: 'ignoreCase', label: 'Ignore case' },
        { path: 'match', label: 'Apply when' },
        { path: 'rules', label: 'Rules' }
    ];
    docs = [
        'Tests the params and continues on `true` or `false`.',
        '',
        'A rule compares a value with a fixed value or with another value. Several rules are combined with *all* (and) or *at least one* (or); a group combines its own rules.',
        '',
        '**Example:** `total` *is greater than* `1000` and (`country` *is not equal to* `DE` or `vip` *is equal to* yes).',
        '',
        'Numbers and numeric texts compare as numbers. A missing value is never equal to anything; use *is set* / *is empty* for that.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.TRUE }, { name: Ports.FALSE }];
    }
    compile(config) {
        const issues = ConditionHandler.issues(config);
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    static issues(config) {
        const issues = [];
        const check = (c, at) => {
            if (c.field === undefined || c.field === '' || c.op === undefined) {
                issues.push(`${at}field and op are required`);
                return;
            }
            for (const path of [c.field, c.valueFrom]) {
                if (path !== undefined) {
                    try {
                        ParamPath.parse(path);
                    }
                    catch (e) {
                        issues.push(`${at}${e instanceof Error ? e.message : String(e)}`);
                    }
                }
            }
        };
        if (config.rules === undefined) {
            check(config, '');
        }
        else if (config.rules.length === 0) {
            issues.push('rules: at least one rule is required');
        }
        else {
            config.rules.forEach((rule, i) => {
                if (rule.rules === undefined) {
                    check(rule, `rules[${i}]: `);
                }
                else if (rule.rules.length === 0) {
                    issues.push(`rules[${i}]: a group needs at least one rule`);
                }
                else {
                    rule.rules.forEach((leaf, j) => {
                        check(leaf, `rules[${i}].rules[${j}]: `);
                    });
                }
            });
        }
        return issues;
    }
    static matches(params, config) {
        return config.rules === undefined ? ConditionHandler.test(params, config) : ConditionHandler.group(params, config.match, config.rules);
    }
    static test(params, c) {
        if (c.field === undefined || c.op === undefined) {
            return false;
        }
        const expected = c.valueFrom === undefined ? c.value : ParamPath.get(params, c.valueFrom);
        return Compare.test(c.op, ParamPath.get(params, c.field), expected, c.ignoreCase === true);
    }
    static group(params, match, rules) {
        const one = (rule) => 'rules' in rule && rule.rules !== undefined ?
            ConditionHandler.group(params, rule.match, rule.rules) :
            ConditionHandler.test(params, rule);
        return match === ConditionMatch.any ? rules.some(one) : rules.every(one);
    }
    run(_ctx, params, config) {
        return Step.next(ConditionHandler.matches(params, config) ? Ports.TRUE : Ports.FALSE, params);
    }
}
//# sourceMappingURL=ConditionHandler.js.map