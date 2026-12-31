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
        { path: 'field', widget: ConfigWidget.path },
        { path: 'valueFrom', widget: ConfigWidget.path }
    ];
    outputs() {
        return [{ name: Ports.TRUE }, { name: Ports.FALSE }];
    }
    compile(config) {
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
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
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
        const ok = config.rules === undefined ? ConditionHandler.test(params, config) : ConditionHandler.group(params, config.match, config.rules);
        return Step.next(ok ? Ports.TRUE : Ports.FALSE, params);
    }
}
//# sourceMappingURL=ConditionHandler.js.map