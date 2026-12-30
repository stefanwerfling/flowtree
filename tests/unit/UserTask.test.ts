// New: tests of UserTask, FormValidator and TextTemplate (human tasks, phase H1)
import {SchemaCompiler} from 'vts';
import {describe, expect, it} from 'vitest';
import {
    CompileException,
    type FormSpec,
    FormFieldType,
    FormValidator,
    ProcessStatus,
    type ProcessState,
    type RouteDecision,
    SchemaProcessState,
    StopReason,
    type TaskInfo,
    TextTemplate,
    WorkflowRuntime
} from '../../src/index.js';
import {type Clock, manualClock, testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

const APPROVAL = {
    title: 'Approve order {{params.order.id}} of {{params.customer}}',
    description: 'Total: {{params.order.total}} EUR',
    form: {
        fields: [
            {key: 'total', type: 'number', label: 'Total', readOnly: true, default: '{{params.order.total}}'},
            {key: 'comment', type: 'textarea', label: 'Comment', required: true, max: 200},
            {key: 'urgent', type: 'boolean', label: 'Urgent'},
            {key: 'reason', type: 'select', label: 'Reason', required: true, visibleIf: {key: 'urgent', equals: true}, options: [{value: 'customer', label: 'Customer'}, {value: 'stock', label: 'Stock'}]}
        ]
    },
    outcomes: [
        {id: 'approve', label: 'Approve', style: 'success'},
        {id: 'reject', label: 'Reject', style: 'danger', validate: false}
    ],
    assignees: {groups: ['sales'], roles: ['admin'], expression: '{{params.manager}}, lead'},
    priority: 'high'
};

const approvalRuntime = (clock: Clock = manualClock(), extra: Record<string, unknown> = {}): WorkflowRuntime => {
    const rt = testRuntime(clock);

    rt.loadDefinition(new Wf()
    .entry('s', 'Start')
    .entry('t', 'UserTask', {...APPROVAL, ...extra})
    .entry('ok', 'Set', {values: {approved: true}})
    .entry('no', 'Set', {values: {approved: false}})
    .entry('late', 'Set', {values: {late: true}})
    .entry('e', 'End')
    .chain('s', 't').edge('t.approve>ok').edge('t.reject>no').chain('ok', 'e').chain('no', 'e')
    .build());

    return rt;
};

const START = {order: {id: 'A-7', total: 120}, customer: 'Muster GmbH', manager: 'anna'};

const taskOf = (state: ProcessState): TaskInfo | undefined => state.tokens[0]?.wait?.task;

const submit = (rt: WorkflowRuntime, state: ProcessState, outcome: string, values: Record<string, unknown>, by: string | null = 'u1'): number => rt.resume(state, 'task', {task: {outcome: outcome, values: values, by: by, at: 5}}, state.tokens[0]?.id);

describe('TextTemplate', () => {
    const scope = {params: {a: {b: 2}, list: [{x: 'first'}], text: 'hi', obj: {k: 1}}, meta: {name: 'M'}, process: {id: 'p1'}};

    it('renders paths of params, meta and process; missing and foreign roots render empty', () => {
        expect(TextTemplate.render('{{params.a.b}} {{ params.list[0].x }} {{meta.name}} {{process.id}}', scope)).toBe('2 first M p1');
        expect(TextTemplate.render('[{{params.nope}}][{{global.x}}][{{params.obj}}]', scope)).toBe('[][][{"k":1}]');
        expect(TextTemplate.render('{{params.__proto__}}{{params.constructor}}', scope)).toBe('');
        expect(TextTemplate.has('x {{params.a}}')).toBe(true);
        expect(TextTemplate.has('x {params.a}')).toBe(false);
    });

    it('keeps the raw value of a single placeholder and renders deep', () => {
        expect(TextTemplate.value('{{params.a.b}}', scope)).toBe(2);
        expect(TextTemplate.value('{{params.missing}}', scope)).toBeNull();
        expect(TextTemplate.value({t: 'v{{params.a.b}}', n: 3, l: ['{{params.text}}']}, scope)).toEqual({t: 'v2', n: 3, l: ['hi']});
    });
});

describe('FormValidator', () => {
    // as rendered by UserTask (default of the read-only field resolved)
    const spec = {fields: APPROVAL.form.fields.map((f) => f.key === 'total' ? {...f, default: 120} : f)} as FormSpec;

    it('finds static issues of a form', () => {
        const issues = FormValidator.check({
            fields: [
                {key: 'a', type: FormFieldType.text, label: 'A'},
                {key: 'a', type: FormFieldType.select, label: ''},
                {key: '1x', type: FormFieldType.text, label: 'X', pattern: '('},
                {key: 'f', type: FormFieldType.file, label: 'F'},
                {key: 'n', type: FormFieldType.number, label: 'N', min: 5, max: 1, visibleIf: {key: 'later', equals: 1}},
                {key: 'later', type: FormFieldType.text, label: 'L'}
            ]
        });

        expect(issues).toEqual([
            'fields[1].key: "a" is used twice',
            'fields[1].label: required',
            'fields[1].options: a select field needs options',
            'fields[2].key: "1x" is not a key (letters, digits, _, $, dotted)',
            'fields[2].pattern: not a valid regular expression',
            'fields[3].type: file fields are not supported yet',
            'fields[4]: min is greater than max',
            'fields[4].visibleIf.key: "later" is not a field before this one'
        ]);
        expect(FormValidator.check(spec)).toEqual([]);
    });

    it('coerces, checks required, keeps read-only defaults, drops hidden and unknown keys', () => {
        const ok = FormValidator.validate(spec, {total: 1, comment: 'fine', urgent: 'true', reason: 'stock', extra: 'x'});

        expect(ok).toEqual({ok: true, values: {total: 120, comment: 'fine', urgent: true, reason: 'stock'}, errors: []});

        const bad = FormValidator.validate(spec, {urgent: true, reason: 'other', comment: 'x'.repeat(201)});

        expect(bad.ok).toBe(false);
        expect(bad.values.total).toBe(120);
        expect(bad.errors).toEqual([
            {key: 'comment', message: 'At most 200 characters'},
            {key: 'reason', message: 'Not one of the choices'}
        ]);

        // hidden field (urgent false) is not required
        expect(FormValidator.validate(spec, {comment: 'c'}).errors).toEqual([]);
        // lenient (e.g. reject): required skipped, types still checked
        expect(FormValidator.validate(spec, {}, {required: false}).ok).toBe(true);
    });

    it('coerces numbers, dates, multiselect and booleans', () => {
        const form: FormSpec = {
            fields: [
                {key: 'n', type: FormFieldType.number, label: 'N', min: 1},
                {key: 'd', type: FormFieldType.date, label: 'D'},
                {key: 'm', type: FormFieldType.multiselect, label: 'M', max: 2, options: [{value: 'a', label: 'A'}, {value: 'b', label: 'B'}, {value: 'c', label: 'C'}]},
                {key: 'agree', type: FormFieldType.boolean, label: 'Agree', required: true},
                {key: 'code', type: FormFieldType.text, label: 'Code', pattern: '^[A-Z]{2}$'}
            ]
        };

        expect(FormValidator.validate(form, {n: ' 3 ', d: '2026-12-30T00:00:00Z', m: ['a', 'a', 'b'], agree: true, code: 'AB'})).toEqual({
            ok: true,
            values: {n: 3, d: Date.parse('2026-12-30T00:00:00Z'), m: ['a', 'b'], agree: true, code: 'AB'},
            errors: []
        });
        expect(FormValidator.validate(form, {n: 0, d: 'soon', m: ['a', 'b', 'c'], code: 'abc'}).errors).toEqual([
            {key: 'n', message: 'At least 1'},
            {key: 'd', message: 'Expected a date'},
            {key: 'm', message: 'Choose at most 2'},
            {key: 'agree', message: 'Required'},
            {key: 'code', message: 'Invalid format'}
        ]);
    });
});

describe('UserTask', () => {
    it('creates a rendered task on the waiting token (no process params in it)', () => {
        const rt = approvalRuntime();
        const state = rt.runSync(rt.create('wf', {params: START}));
        const task = taskOf(state);

        expect(state.status).toBe(ProcessStatus.waiting);
        expect(state.tokens[0]).toMatchObject({entry: 't', stop: {reason: StopReason.wait}, wait: {event: 'task', port: null}});
        expect(task).toMatchObject({
            title: 'Approve order A-7 of Muster GmbH',
            description: 'Total: 120 EUR',
            assignees: {users: ['anna', 'lead'], groups: ['sales'], roles: ['admin']},
            priority: 'high',
            claim: true,
            due: null,
            created: 1_000_000
        });
        expect(task?.form?.fields[0].default).toBe(120);
        expect(task?.outcomes.map((o) => o.id)).toEqual(['approve', 'reject']);
        expect(JSON.stringify(task)).not.toContain('manager');

        // the state with the task is a valid, serializable ProcessState
        expect(SchemaCompiler.validate(SchemaProcessState, JSON.parse(JSON.stringify(state)), []) as unknown).toBe(true);
    });

    it('rejects an invalid submission (waits again with errors), then continues on the chosen outcome', () => {
        const rt = approvalRuntime();
        const state = rt.runSync(rt.create('wf', {params: START}));

        expect(submit(rt, state, 'approve', {comment: ''})).toBe(1);
        rt.runSync(state);
        expect(state.status).toBe(ProcessStatus.waiting);
        expect(taskOf(state)?.errors).toEqual([{key: 'comment', message: 'Required'}]);
        expect(state.tokens[0].params.task).toBeUndefined();
        expect(taskOf(state)?.created).toBe(1_000_000);

        submit(rt, state, 'approve', {comment: 'ok', total: 1});
        rt.runSync(state);
        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toMatchObject({
            approved: true,
            customer: 'Muster GmbH',
            task: {outcome: 'approve', values: {comment: 'ok', total: 120, urgent: false}, by: 'u1', at: 5}
        });
    });

    it('rejects without required fields and refuses unknown outcomes', () => {
        const rt = approvalRuntime();
        const state = rt.runSync(rt.create('wf', {params: START}));

        submit(rt, state, 'delete', {});
        rt.runSync(state);
        expect(taskOf(state)?.errors).toEqual([{key: '', message: 'Unknown outcome "delete"'}]);

        submit(rt, state, 'reject', {});
        rt.runSync(state);
        expect(state.result).toMatchObject({approved: false, task: {outcome: 'reject', values: {total: 120, urgent: false}}});
    });

    it('continues on timeout when the due time passes', () => {
        const clock = manualClock();
        const rt = approvalRuntime(clock, {due: {seconds: 60}});

        rt.loadDefinition(new Wf('due')
        .entry('s', 'Start').entry('t', 'UserTask', {...APPROVAL, due: {seconds: 60}}).entry('late', 'Set', {values: {late: true}}).entry('e', 'End')
        .chain('s', 't').edge('t.approve>e').edge('t.reject>e').edge('t.timeout>late').chain('late', 'e')
        .build());

        const state = rt.runSync(rt.create('due', {params: START}));

        expect(taskOf(state)?.due).toBe(1_060_000);
        expect(state.wakeAt).toBe(1_060_000);

        clock.advance(60_000);
        rt.runSync(state);
        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toMatchObject({late: true});
    });

    it('does not take a stale submission of an earlier task as its own', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf('two')
        .entry('s', 'Start').entry('t1', 'UserTask', {title: 'First'}).entry('t2', 'UserTask', {title: 'Second'}).entry('e', 'End')
        .edge('s.action>t1').edge('t1.done>t2').edge('t2.done>e')
        .build());

        const state = rt.runSync(rt.create('two'));

        submit(rt, state, 'done', {});
        rt.runSync(state);
        expect(state.tokens[0].entry).toBe('t2');
        expect(taskOf(state)?.title).toBe('Second');
        expect(state.tokens[0].params.task).toMatchObject({outcome: 'done'});
    });

    it('runs on the owner node even when the router sends the type elsewhere', () => {
        const clock = manualClock();
        const rt = new WorkflowRuntime({
            handlers: testRegistry(),
            now: clock.now,
            nodeId: 'n1',
            router: {route: (step): RouteDecision => step.type === 'UserTask' ? {target: 'node', node: 'n2'} : {target: 'local'}}
        });

        rt.loadDefinition(new Wf().entry('s', 'Start').entry('t', 'UserTask', {title: 'Here'}).entry('e', 'End').edge('s.action>t').edge('t.done>e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.tokens[0]).toMatchObject({entry: 't', stop: {reason: StopReason.wait}});
        expect(taskOf(state)?.title).toBe('Here');
    });

    it('refuses bad configs at compile time', () => {
        const rt = testRuntime(manualClock());
        const load = (config: Record<string, unknown>): unknown => rt.loadDefinition(new Wf().entry('s', 'Start').entry('t', 'UserTask', config).chain('s', 't').build());

        expect(() => load({title: ' '})).toThrow(CompileException);
        expect(() => load({title: 'x', outcomes: [{id: 'Approve', label: 'A'}]})).toThrow(/not a port name/u);
        expect(() => load({title: 'x', outcomes: [{id: 'timeout', label: 'T'}]})).toThrow(/reserved/u);
        expect(() => load({title: 'x', due: {seconds: 1, until: 2}})).toThrow(/exactly one/u);
        expect(() => load({title: 'x', form: {fields: [{key: 's', type: 'select', label: 'S'}]}})).toThrow(/needs options/u);
    });
});