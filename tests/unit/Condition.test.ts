// New: tests of Condition rules (U3): valueFrom, match all / any, one level of groups
import {describe, expect, it} from 'vitest';
import {CompileException, ConditionHandler, ConditionMatch, ConditionOperator, ProcessStatus, type WorkflowDefinition} from '../../src/index.js';
import {manualClock, testRuntime, Wf} from './runtimeHelpers.js';

const params = {order: {total: 1200, limit: 1000, country: 'DE'}, vip: false};

describe('Condition', () => {
    it('compares with a value or another param', () => {
        expect(ConditionHandler.test(params, {field: 'order.total', op: ConditionOperator.gt, value: 1000})).toBe(true);
        expect(ConditionHandler.test(params, {field: 'order.total', op: ConditionOperator.gt, valueFrom: 'order.limit'})).toBe(true);
        expect(ConditionHandler.test(params, {field: 'order.limit', op: ConditionOperator.gt, valueFrom: 'order.total'})).toBe(false);
    });

    it('combines rules and groups', () => {
        const large = {field: 'order.total', op: ConditionOperator.gt, valueFrom: 'order.limit'};
        const foreign = {field: 'order.country', op: ConditionOperator.ne, value: 'de', ignoreCase: true};
        const vip = {field: 'vip', op: ConditionOperator.eq, value: true};

        expect(ConditionHandler.group(params, undefined, [large, foreign])).toBe(false);
        expect(ConditionHandler.group(params, ConditionMatch.any, [large, foreign])).toBe(true);
        // large and (foreign or vip)
        expect(ConditionHandler.group(params, ConditionMatch.all, [large, {match: ConditionMatch.any, rules: [foreign, vip]}])).toBe(false);
        // vip or (large and not foreign)
        expect(ConditionHandler.group(params, ConditionMatch.any, [vip, {rules: [large, {...foreign, op: ConditionOperator.eq}]}])).toBe(true);
    });

    it('runs with rules and checks them on compile', () => {
        const rt = testRuntime(manualClock());
        const def = (config: Record<string, unknown>): WorkflowDefinition => new Wf()
        .entry('s', 'Start')
        .entry('c', 'Condition', config)
        .entry('yes', 'Set', {values: {result: 'yes'}})
        .entry('no', 'Set', {values: {result: 'no'}})
        .entry('e', 'End')
        .chain('s', 'c')
        .edge('c.true>yes')
        .edge('c.false>no')
        .edge('yes.action>e')
        .edge('no.action>e')
        .build();

        rt.loadDefinition(def({match: 'any', rules: [{field: 'vip', op: 'eq', value: true}, {field: 'order.total', op: 'gte', valueFrom: 'order.limit'}]}));

        const state = rt.runSync(rt.create('wf', {params: params}));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result?.result).toBe('yes');
        expect(() => rt.loadDefinition(def({rules: [{rules: []}, {field: 'x'}]}))).toThrow(CompileException);
        expect(() => rt.loadDefinition(def({}))).toThrow(/field and op are required/u);
    });
});