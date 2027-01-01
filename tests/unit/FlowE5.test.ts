// New: entries of E5 (outcomes of End / SubWorkflow, MaxTry, Anchor / Jump)
import {describe, expect, it} from 'vitest';
import {
    type CompileIssue,
    type CompileResult,
    MemoryExecutionQueue,
    MemoryProcessStore,
    ProcessEngine,
    ProcessStatus,
    StepResultCodec,
    SubWorkflowHandler,
    TraceMode,
    WorkflowCompiler,
    WorkflowParams,
    WorkflowRuntime
} from '../../src/index.js';
import {manualClock, testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

/**
 * Error messages of a compile result.
 * @param {CompileResult} result
 * @returns {string[]}
 */
const errorsOf = (result: CompileResult): string[] => result.ok ? [] : result.errors.map((e: CompileIssue): string => e.message);

/**
 * Child with two outcomes: approved when params.ok, else rejected.
 * @returns {Wf}
 */
const child = (): Wf => new Wf('child')
.entry('s', 'Start')
.entry('c', 'Condition', {field: 'ok', op: 'eq', value: true})
.entry('yes', 'End', {outcome: 'approved'})
.entry('no', 'End', {outcome: 'rejected'})
.edge('s.action>c')
.edge('c.true>yes')
.edge('c.false>no');

/**
 * Parent that continues on the outcome ports of the child.
 * @returns {Wf}
 */
const parent = (): Wf => new Wf('parent')
.entry('s', 'Start')
.entry('sub', 'SubWorkflow', {workflow: 'child', outcomes: ['approved', 'rejected']})
.entry('a', 'Set', {values: {path: 'a'}})
.entry('r', 'Set', {values: {path: 'r'}})
.entry('o', 'Set', {values: {path: 'other'}})
.entry('e', 'End')
.edge('s.action>sub')
.edge('sub.approved>a')
.edge('sub.rejected>r')
.edge('sub.action>o')
.chain('a', 'e')
.chain('r', 'e')
.chain('o', 'e');

describe('E5: outcomes of End and SubWorkflow', () => {
    it('keeps the outcome of the End reached', () => {
        const rt = testRuntime();

        rt.loadDefinition(child().build());

        expect(rt.runSync(rt.create('child', {params: {ok: true}})).outcome).toBe('approved');
        expect(rt.runSync(rt.create('child', {params: {ok: false}})).outcome).toBe('rejected');
    });

    it('continues a SubWorkflow on the port of the outcome, else on action', () => {
        const rt = testRuntime();

        rt.loadDefinition(child().build());
        rt.loadDefinition(parent().build());

        expect(rt.runSync(rt.create('parent', {params: {ok: true}})).result?.path).toBe('a');
        expect(rt.runSync(rt.create('parent', {params: {ok: false}})).result?.path).toBe('r');

        // an outcome that is not listed goes on action
        rt.loadDefinition(new Wf('child', 2).entry('s', 'Start').entry('e', 'End', {outcome: 'unknown'}).chain('s', 'e').build());

        expect(rt.runSync(rt.create('parent')).result?.path).toBe('other');
    });

    it('passes the outcome to a waiting parent through the ProcessEngine', async() => {
        const clock = manualClock();
        const queue = new MemoryExecutionQueue();
        let id = 0;
        const engine = new ProcessEngine({
            store: new MemoryProcessStore(clock.now),
            queue: queue,
            runtime: {handlers: testRegistry(), now: clock.now, idGenerator: (): string => `id${++id}`}
        });

        await engine.deploy(new Wf('child').entry('s', 'Start').entry('w', 'Wait', {event: 'decide'})
        .entry('c', 'Condition', {field: 'ok', op: 'eq', value: true})
        .entry('yes', 'End', {outcome: 'approved'})
        .entry('no', 'End', {outcome: 'rejected'})
        .chain('s', 'w', 'c')
        .edge('c.true>yes')
        .edge('c.false>no')
        .build());
        await engine.deploy(parent().build());
        await engine.listen();

        const started = await engine.start('parent');

        await queue.idle();

        const kid = (await engine.get(started.id))?.tokens[0].wait?.event?.replace('subprocess:', '') ?? '';

        await engine.resume(kid, 'decide', {ok: false});
        await queue.idle();

        const done = await engine.get(started.id);

        expect(done?.status).toBe(ProcessStatus.ended);
        expect(done?.result?.path).toBe('r');
    });

    it('lists the outcomes of a workflow and offers them as ports', () => {
        expect(SubWorkflowHandler.outcomesOf(child().entry('x', 'End', {outcome: 'approved'}).build())).toEqual(['approved', 'rejected']);
        expect(new SubWorkflowHandler().outputs({workflow: 'w', outcomes: ['Done', 'done', '', 'action']}).map((p) => p.name)).toEqual(['action', 'Done']);
    });

    it('sends the outcome through the protocol codec', () => {
        const data = StepResultCodec.toData({kind: 'end', params: {a: 1}, terminate: false, outcome: 'ok'});

        expect(data.outcome).toBe('ok');
        expect(StepResultCodec.fromData(data)).toEqual({kind: 'end', params: {a: 1}, terminate: false, outcome: 'ok'});
    });
});

describe('E5: MaxTry', () => {
    const loop = (config: Record<string, unknown>): Wf => new Wf('loop')
    .entry('s', 'Start')
    .entry('m', 'MaxTry', config)
    .entry('fail', 'Set', {values: {tried: true}})
    .entry('give', 'End')
    .edge('s.action>m')
    .edge('m.action>fail')
    .edge('fail.action>m')
    .edge('m.tryout>give');

    it('passes max times on action, then on tryout, and starts again', () => {
        const rt = testRuntime();

        rt.loadDefinition(loop({max: 3, target: 'try'}).settings({trace: TraceMode.steps}).build());

        const state = rt.runSync(rt.create('loop'));
        const ports = (state.trace ?? []).filter((t) => t.entry === 'm').map((t) => t.ports?.[0]);

        expect(state.status).toBe(ProcessStatus.ended);
        expect(ports).toEqual(['action', 'action', 'action', 'tryout']);
        expect(state.result?.try).toBe(4);
        expect(state.global['maxtry.m']).toBeUndefined();
    });

    it('keeps counting with keep and a name', () => {
        const rt = testRuntime();

        rt.loadDefinition(loop({max: 1, name: 'calls', keep: true}).build());

        expect(rt.runSync(rt.create('loop')).global['maxtry.calls']).toBe(2);
    });

    it('checks the config', () => {
        const result = WorkflowCompiler.compile(loop({max: 0, name: 'a b', target: 'x.__proto__'}).build(), testRegistry());

        expect(result.ok).toBe(false);
        expect(errorsOf(result).join()).toMatch(/max: .*name: .*target: /u);
    });
});

describe('E5: Anchor and Jump', () => {
    const jumps = (): Wf => new Wf('jumps')
    .entry('s', 'Start')
    .entry('c', 'Condition', {field: 'go', op: 'eq', value: true})
    .entry('j', 'Jump', {anchor: 'finish'})
    .entry('n', 'Set', {values: {path: 'direct'}})
    .entry('a', 'Anchor', {name: 'finish'})
    .entry('f', 'Set', {values: {done: true}})
    .entry('e', 'End')
    .edge('s.action>c')
    .edge('c.true>j')
    .edge('c.false>n')
    .edge('n.action>a')
    .chain('a', 'f', 'e');

    it('continues at the Anchor of the same name', () => {
        const rt = testRuntime();

        rt.loadDefinition(jumps().build());

        expect(rt.runSync(rt.create('jumps', {params: {go: true}})).result).toEqual({go: true, done: true});
        expect(rt.runSync(rt.create('jumps', {params: {go: false}})).result).toEqual({go: false, path: 'direct', done: true});
    });

    it('reports a missing or duplicate Anchor at compile time', () => {
        const missing = WorkflowCompiler.compile(new Wf().entry('s', 'Start').entry('j', 'Jump', {anchor: 'nowhere'}).chain('s', 'j').build(), testRegistry());

        expect(missing.ok).toBe(false);
        expect(errorsOf(missing)[0]).toMatch(/no Anchor "nowhere"/u);

        const twice = WorkflowCompiler.compile(jumps().entry('a2', 'Anchor', {name: 'finish'}).build(), testRegistry());

        expect(twice.ok).toBe(false);
        expect(errorsOf(twice)[0]).toMatch(/anchor "finish" is used by entry "a" too/u);
    });

    it('follows jumps in the design-time params', () => {
        const flow = WorkflowParams.analyze(new Wf('p')
        .entry('s', 'Start')
        .entry('set', 'Set', {values: {x: 1}})
        .entry('j', 'Jump', {anchor: 'here'})
        .entry('a', 'Anchor', {name: 'here'})
        .entry('e', 'End')
        .chain('s', 'set', 'j')
        .chain('a', 'e')
        .build(), testRegistry());

        expect(flow.get('e')?.input.map((p) => p.path)).toEqual(['x']);
    });

    it('runs in the plain runtime without a store', () => {
        const rt = new WorkflowRuntime({handlers: testRegistry()});

        rt.loadDefinition(jumps().build());

        expect(rt.runSync(rt.create('jumps', {params: {go: true}})).status).toBe(ProcessStatus.ended);
    });
});