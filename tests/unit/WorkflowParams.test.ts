// New: tests of the design-time params (U1): ParamSpecs helpers, handler params(), WorkflowParams data flow
import {describe, expect, it} from 'vitest';
import {EntryHandlerRegistry, FormFieldType, type ParamSpec, ParamSpecs, ParamType, registerBasicHandlers, WorkflowParams} from '../../src/index.js';
import {testRegistry, Wf} from './runtimeHelpers.js';

const paths = (list: readonly ParamSpec[] | undefined): string[] => (list ?? []).map((s: ParamSpec): string => s.path);

describe('ParamSpecs', () => {
    const base: ParamSpec[] = [
        {path: 'order', type: ParamType.object},
        {path: 'order.total', type: ParamType.number},
        {path: 'name', type: ParamType.string}
    ];

    it('sets, removes, renames and copies with children', () => {
        expect(paths(ParamSpecs.set(base, {path: 'order', type: ParamType.string}))).toEqual(['name', 'order']);
        expect(paths(ParamSpecs.remove(base, 'order'))).toEqual(['name']);
        expect(paths(ParamSpecs.keepOnly(base, ['order']))).toEqual(['order', 'order.total']);
        expect(paths(ParamSpecs.rename(base, 'order', 'o'))).toEqual(['name', 'o', 'o.total']);
        expect(paths(ParamSpecs.copy(base, 'order', 'o'))).toEqual(['order', 'order.total', 'name', 'o', 'o.total']);
        expect(ParamSpecs.copy(base, 'missing', 'x').at(-1)).toEqual({path: 'x', type: ParamType.unknown});
    });

    it('derives types from values and forms', () => {
        expect(ParamSpecs.fromValue('a', {b: 1, c: ['x'], d: {e: true}})).toEqual([
            {path: 'a', type: 'object'}, {path: 'a.b', type: 'number'}, {path: 'a.c', type: 'array'},
            {path: 'a.d', type: 'object'}, {path: 'a.d.e', type: 'boolean'}
        ]);
        expect(ParamSpecs.fromForm({fields: [
            {key: 'from', type: FormFieldType.date, label: 'From', required: true},
            {key: 'hint', type: FormFieldType.info, label: 'Hint'},
            {key: 'note', type: FormFieldType.textarea, label: 'Note', help: 'Optional'}
        ]}, 'v')).toEqual([
            {path: 'v.from', type: FormFieldType.date, label: 'From'},
            {path: 'v.note', type: 'string', label: 'Note', description: 'Optional', partial: true}
        ]);
    });

    it('unions incoming lists: missing = partial, type conflict = unknown', () => {
        const u = ParamSpecs.union([
            [{path: 'a', type: ParamType.number, source: 'x'}, {path: 'b', type: ParamType.string}],
            [{path: 'a', type: ParamType.string, source: 'y'}]
        ]);

        expect(u).toEqual([{path: 'a', type: 'unknown'}, {path: 'b', type: 'string', partial: true}]);
    });
});

describe('WorkflowParams', () => {
    it('follows start form, set, condition branches and a user task', () => {
        const def = new Wf()
        .entry('s', 'Start', {form: {fields: [{key: 'amount', type: 'number', label: 'Amount', required: true}]}})
        .entry('set', 'Set', {values: {customer: {name: 'ACME'}}, copy: {total: 'amount'}})
        .entry('c', 'Condition', {field: 'total', op: 'gt', value: 100})
        .entry('t', 'UserTask', {title: 'Approve', form: {fields: [{key: 'ok', type: 'boolean', label: 'OK', required: true}]}, outcomes: [{id: 'yes', label: 'Yes'}]})
        .entry('e', 'End')
        .chain('s', 'set', 'c')
        .edge('c.true>t')
        .edge('c.false>e')
        .edge('t.yes>e')
        .build();
        const flow = WorkflowParams.analyze(def, testRegistry());

        expect(flow.get('s')?.input).toEqual([]);
        expect(flow.get('set')?.input).toEqual([{path: 'amount', type: 'number', label: 'Amount', source: 's'}]);
        expect(flow.get('c')?.input).toEqual([
            {path: 'amount', type: 'number', label: 'Amount', source: 's'},
            {path: 'customer', type: 'object', source: 'set'},
            {path: 'customer.name', type: 'string', source: 'set'},
            {path: 'total', type: 'number', label: 'Amount', source: 'set'}
        ]);
        expect(paths(flow.get('t')?.outputs.yes)).toEqual([
            'amount', 'customer', 'customer.name', 'task', 'task.at', 'task.by', 'task.outcome', 'task.values', 'task.values.ok', 'total'
        ]);
        // End: from the condition (no task) and from the task -> task params are partial
        const end = flow.get('e')?.input ?? [];

        expect(end.find((s: ParamSpec): boolean => s.path === 'task.outcome')).toMatchObject({partial: true, source: 't'});
        expect(end.find((s: ParamSpec): boolean => s.path === 'amount')?.partial).toBeUndefined();
    });

    it('handles split / join and loops, unknown types pass params on', () => {
        const def = new Wf()
        .entry('s', 'Start')
        .entry('init', 'Set', {values: {list: [1, 2], n: 0}})
        .entry('sp', 'Split', {field: 'list', as: 'x'})
        .entry('p', 'Plugin.Unknown')
        .entry('j', 'Join', {key: 'all'})
        .entry('loop', 'Set', {values: {again: true}})
        .entry('c', 'Condition', {field: 'n', op: 'lt', value: 3})
        .entry('e', 'End')
        .chain('s', 'init')
        .edge('init.action>sp')
        .edge('sp.item>p')
        .edge('p.action>j')
        .edge('sp.empty>j')
        .edge('j.action>c')
        .edge('c.true>loop')
        .edge('loop.action>sp')
        .edge('c.false>e')
        .build();
        const flow = WorkflowParams.analyze(def, testRegistry());

        expect(paths(flow.get('p')?.input)).toEqual(['again', 'all', 'list', 'n', 'x', 'xIndex']);
        expect(flow.get('p')?.input.find((s: ParamSpec): boolean => s.path === 'again')?.partial).toBe(true);
        expect(flow.get('p')?.outputs.action).toEqual(flow.get('p')?.input);
        expect(flow.get('j')?.input.find((s: ParamSpec): boolean => s.path === 'x')?.partial).toBe(true);
        expect(flow.get('c')?.input.find((s: ParamSpec): boolean => s.path === 'all')).toMatchObject({type: 'array', source: 'j'});
        expect(flow.get('e')?.input.find((s: ParamSpec): boolean => s.path === 'all')?.partial).toBeUndefined();
    });

    it('survives broken configs and passes the start params', () => {
        const def = new Wf()
        .entry('s', 'Start', {form: 'broken'})
        .entry('f', 'FieldTo', {fieldTo: {a: 'b'}})
        .entry('t', 'UserTask', {})
        .chain('s', 'f')
        .edge('f.action>t')
        .build();
        const flow = WorkflowParams.analyze(def, testRegistry(), {start: [{path: 'a', type: ParamType.string}]});

        expect(flow.get('f')?.input).toEqual([{path: 'a', type: 'string'}]);
        expect(flow.get('t')?.input).toEqual([{path: 'b', type: 'string', source: 'f'}]);
        expect(Object.keys(flow.get('t')?.outputs ?? {})).toEqual(['done']);
    });
});
describe('configHints', () => {
    it('point to fields of the config schema', () => {
        type Desc = {type?: string; items?: Record<string, Desc>;};

        for (const handler of testRegistry().list()) {
            for (const hint of handler.configHints ?? []) {
                let desc = handler.configSchema?.describe() as Desc | undefined;

                for (const key of hint.path.split('.')) {
                    desc = desc?.items?.[key];
                }

                expect(desc, `${handler.type}: ${hint.path}`).toBeDefined();
            }
        }
    });

    it('label every top-level config field and document every basic entry', () => {
        type Desc = {items?: Record<string, unknown>;};

        for (const handler of registerBasicHandlers(new EntryHandlerRegistry()).list()) {
            expect(handler.docs, handler.type).toMatch(/\S/u);

            const labelled = new Set((handler.configHints ?? []).filter((h) => h.label !== undefined).map((h) => h.path));

            for (const key of Object.keys((handler.configSchema?.describe() as Desc | undefined)?.items ?? {})) {
                expect(labelled.has(key), `${handler.type}: ${key}`).toBe(true);
            }
        }
    });
});