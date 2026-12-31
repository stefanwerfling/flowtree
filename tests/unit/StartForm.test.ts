// New: tests of the start form of Start (human tasks, phase H6)
import {describe, expect, it} from 'vitest';
import {CompileException, FormFieldType, FormValidator, ProcessStatus, type StartConfig} from '../../src/index.js';
import {manualClock, testRuntime, Wf} from './runtimeHelpers.js';

const START: StartConfig = {
    description: 'Ask for leave',
    form: {
        fields: [
            {key: 'from', type: FormFieldType.date, label: 'From', required: true},
            {key: 'days', type: FormFieldType.number, label: 'Days', required: true, min: 1, max: 30},
            {key: 'note', type: FormFieldType.textarea, label: 'Note'}
        ]
    }
};

describe('Start form', () => {
    it('keeps the params of every trigger unchecked', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf().entry('s', 'Start', START).entry('e', 'End').chain('s', 'e').build());

        const state = rt.runSync(rt.create('wf', {params: {days: 'many'}}));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toEqual({days: 'many'});
    });

    it('validates start values with FormValidator', () => {
        const form = START.form;

        expect(form).toBeDefined();

        if (form === undefined) {
            return;
        }

        expect(FormValidator.validate(form, {days: 40}).errors.map((e) => e.key)).toEqual(['from', 'days']);

        const ok = FormValidator.validate(form, {from: '2027-01-04', days: '3'});

        expect(ok.ok).toBe(true);
        expect(ok.values).toEqual({from: Date.parse('2027-01-04'), days: 3});
    });

    it('refuses a bad start form at compile time', () => {
        const rt = testRuntime(manualClock());
        const load = (config: Record<string, unknown>): unknown => rt.loadDefinition(new Wf().entry('s', 'Start', config).entry('e', 'End').chain('s', 'e').build());

        expect(() => load({form: {fields: [{key: 'k', type: 'select', label: 'K'}]}})).toThrow(/form\.fields\[0\].*needs options/u);
        expect(() => load({form: {fields: [{key: 'k', type: 'text', label: 'K'}, {key: 'k', type: 'text', label: 'K2'}]}})).toThrow(CompileException);
        expect(() => load({unknown: true})).toThrow(CompileException);
        expect(load({})).toBeDefined();
    });
});