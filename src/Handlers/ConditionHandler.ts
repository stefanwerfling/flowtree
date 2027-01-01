// New: basic entry Condition
import {
    type ConditionConfig,
    type ConditionLeaf,
    ConditionMatch,
    type ConditionOperator,
    type ConditionRule,
    type ConfigFieldHint,
    ConfigWidget,
    SchemaConditionConfig
} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {Compare} from './Compare.js';

/**
 * One comparison: a param, an operator and a value (literal or from another param).
 */
type Comparison = {
    field?: string;
    op?: ConditionOperator;
    value?: unknown;
    valueFrom?: string;
    ignoreCase?: boolean;
};

/**
 * Condition - port true or false. Either one comparison (field, op, value or valueFrom) or rules combined with
 * match all / any; a rule is a comparison or a group of comparisons (one level, like the query builder of format 1).
 */
export class ConditionHandler implements EntryHandler<ConditionConfig> {

    public readonly type = 'Condition';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaConditionConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'Value', widget: ConfigWidget.path},
        {path: 'op', label: 'Operator'},
        {path: 'value', label: 'Compare with'},
        {path: 'valueFrom', label: 'Compare with the value of', widget: ConfigWidget.path},
        {path: 'ignoreCase', label: 'Ignore case'},
        {path: 'match', label: 'Apply when'},
        {path: 'rules', label: 'Rules'}
    ];
    public readonly docs = [
        'Tests the params and continues on `true` or `false`.',
        '',
        'A rule compares a value with a fixed value or with another value. Several rules are combined with *all* (and) or *at least one* (or); a group combines its own rules.',
        '',
        '**Example:** `total` *is greater than* `1000` and (`country` *is not equal to* `DE` or `vip` *is equal to* yes).',
        '',
        'Numbers and numeric texts compare as numbers. A missing value is never equal to anything; use *is set* / *is empty* for that.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.TRUE}, {name: Ports.FALSE}];
    }

    /**
     * Check that every comparison is complete and the paths parse.
     * @param {ConditionConfig} config
     * @returns {ConditionConfig}
     */
    public compile(config: ConditionConfig): ConditionConfig {
        const issues = ConditionHandler.issues(config);

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    /**
     * Problems of a condition (incomplete comparisons, paths that do not parse, empty groups); also used for the
     * filter of the triggers.
     * @param {ConditionConfig} config
     * @returns {string[]}
     */
    public static issues(config: ConditionConfig): string[] {
        const issues: string[] = [];
        const check = (c: Comparison, at: string): void => {
            if (c.field === undefined || c.field === '' || c.op === undefined) {
                issues.push(`${at}field and op are required`);
                return;
            }

            for (const path of [c.field, c.valueFrom]) {
                if (path !== undefined) {
                    try {
                        ParamPath.parse(path);
                    } catch (e) {
                        issues.push(`${at}${e instanceof Error ? e.message : String(e)}`);
                    }
                }
            }
        };

        if (config.rules === undefined) {
            check(config, '');
        } else if (config.rules.length === 0) {
            issues.push('rules: at least one rule is required');
        } else {
            config.rules.forEach((rule: ConditionRule, i: number): void => {
                if (rule.rules === undefined) {
                    check(rule, `rules[${i}]: `);
                } else if (rule.rules.length === 0) {
                    issues.push(`rules[${i}]: a group needs at least one rule`);
                } else {
                    rule.rules.forEach((leaf: ConditionLeaf, j: number): void => {
                        check(leaf, `rules[${i}].rules[${j}]: `);
                    });
                }
            });
        }

        return issues;
    }

    /**
     * Whether a condition holds for the params.
     * @param {Params} params
     * @param {ConditionConfig} config
     * @returns {boolean}
     */
    public static matches(params: Params, config: ConditionConfig): boolean {
        return config.rules === undefined ? ConditionHandler.test(params, config) : ConditionHandler.group(params, config.match, config.rules);
    }

    /**
     * Test one comparison.
     * @param {Params} params
     * @param {Comparison} c
     * @returns {boolean}
     */
    public static test(params: Params, c: Comparison): boolean {
        if (c.field === undefined || c.op === undefined) {
            return false;
        }

        const expected = c.valueFrom === undefined ? c.value : ParamPath.get(params, c.valueFrom);

        return Compare.test(c.op, ParamPath.get(params, c.field), expected, c.ignoreCase === true);
    }

    /**
     * Combine rules (all: every rule, any: at least one).
     * @param {Params} params
     * @param {ConditionMatch|undefined} match
     * @param {readonly (ConditionRule|ConditionLeaf)[]} rules
     * @returns {boolean}
     */
    public static group(params: Params, match: ConditionMatch | undefined, rules: readonly (ConditionRule | ConditionLeaf)[]): boolean {
        const one = (rule: ConditionRule | ConditionLeaf): boolean => 'rules' in rule && rule.rules !== undefined ?
            ConditionHandler.group(params, rule.match, rule.rules) :
            ConditionHandler.test(params, rule);

        return match === ConditionMatch.any ? rules.some(one) : rules.every(one);
    }

    public run(_ctx: RunContext, params: Params, config: ConditionConfig): StepResult {
        return Step.next(ConditionHandler.matches(params, config) ? Ports.TRUE : Ports.FALSE, params);
    }

}