// New: tests of WorkflowRuntime (tokens, split / join, limits, stops, breakpoints, trace, adopt)
import {beforeEach, describe, expect, it} from 'vitest';
import {
    EntryBreakpoint,
    EntryOnError,
    ParamPath,
    type ProcessState,
    ProcessStatus,
    RuntimeException,
    SchemaProcessState,
    StopReason,
    type Token,
    type TraceRecord,
    TraceMode,
    WorkflowCompiler,
    WorkflowConverter,
    WorkflowRuntime
} from '../../src/index.js';
import {buildSample, resetManager} from './helpers.js';
import {type Clock, manualClock, testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

const reasons = (state: ProcessState): (string | undefined)[] => state.tokens.map((t: Token): string | undefined => t.stop?.reason);

describe('WorkflowRuntime: graph execution', () => {
    let clock: Clock;
    let rt: ReturnType<typeof testRuntime>;

    beforeEach(() => {
        clock = manualClock();
        rt = testRuntime(clock);
    });

    it('runs start -> action -> end and keeps a valid, JSON-serializable state', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start').entry('a', 'TrailAction', {}, undefined, 'A').entry('b', 'TrailAction', {}, undefined, 'B').entry('e', 'End')
        .chain('s', 'a', 'b', 'e').build());

        const state = rt.create('wf', {params: {x: 1}});

        expect(state.status).toBe(ProcessStatus.new);
        rt.runSync(state);

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toEqual({x: 1, trail: ['A', 'B']});
        expect(state.tokens).toEqual([]);
        expect(state.stats).toMatchObject({steps: 4, stepsTotal: 4, began: 1_000_000, ended: 1_000_000});
        expect(state.wakeAt).toBeNull();
        expect(SchemaProcessState.validate(JSON.parse(JSON.stringify(state)), [])).toBe(true);
    });

    it('follows condition and switch branches', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('c', 'Condition', {field: 'order.total', op: 'gt', value: 100})
        .entry('sw', 'Switch', {field: 'country', cases: [{port: 'de', value: 'DE'}, {port: 'at', value: 'at'}], ignoreCase: true})
        .entry('big', 'Set', {values: {size: 'big'}})
        .entry('de', 'Set', {values: {'ship.zone': 1}})
        .entry('at', 'Set', {values: {'ship.zone': 2}})
        .entry('other', 'Set', {values: {'ship.zone': 9}})
        .entry('e', 'End')
        .edge('s.action>c').edge('c.true>big').edge('c.false>sw').edge('big.action>sw')
        .edge('sw.de>de').edge('sw.at>at').edge('sw.default>other')
        .chain('de', 'e').chain('at', 'e').chain('other', 'e')
        .build());

        const run = (params: Record<string, unknown>): unknown => rt.runSync(rt.create('wf', {params: params})).result;

        expect(run({order: {total: 500}, country: 'de'})).toEqual({order: {total: 500}, country: 'de', size: 'big', ship: {zone: 1}});
        expect(run({order: {total: 5}, country: 'AT'})).toEqual({order: {total: 5}, country: 'AT', ship: {zone: 2}});
        expect(run({country: 'FR'})).toEqual({country: 'FR', ship: {zone: 9}});
    });

    it('switches by operators, other values and own rules', () => {
        rt.loadDefinition({...new Wf()
        .entry('s', 'Start')
        .entry('sw', 'Switch', {field: 'total', cases: [
            {port: 'huge', op: 'gte', value: 10000},
            {port: 'over', op: 'gt', valueFrom: 'limit'},
            {port: 'vip', match: 'any', rules: [{field: 'customer.vip', op: 'eq', value: true}, {field: 'customer.name', op: 'contains', value: 'GmbH'}]},
            {port: 'zero', value: 0}
        ]})
        .entry('e', 'End')
        .edge('s.action>sw').edge('sw.huge>e').edge('sw.over>e').edge('sw.vip>e').edge('sw.zero>e').edge('sw.default>e')
        .build(), settings: {trace: TraceMode.steps}});

        const port = (params: Record<string, unknown>): string | undefined => {
            const state = rt.runSync(rt.create('wf', {params: params}));

            return state.trace?.find((r): boolean => r.entry === 'sw')?.ports?.[0];
        };

        expect(port({total: 20000, limit: 100})).toBe('huge');
        expect(port({total: 500, limit: 100})).toBe('over');
        expect(port({total: 50, limit: 100, customer: {name: 'ACME GmbH'}})).toBe('vip');
        expect(port({total: 0, limit: 100})).toBe('zero');
        expect(port({total: 7, limit: 100})).toBe('default');
    });

    it('checks the cases of a switch', () => {
        const errors = (config: Record<string, unknown>): string => {
            const result = WorkflowCompiler.compile(new Wf().entry('s', 'Start').entry('sw', 'Switch', config).entry('e', 'End')
            .edge('s.action>sw').edge('sw.default>e').build(), testRegistry());

            return result.ok ? '' : result.errors.map((e: {message: string;}): string => e.message).join(' | ');
        };

        expect(errors({field: 'x', cases: [{port: 'a', value: 1}]})).toBe('');
        expect(errors({cases: [{port: 'a', rules: [{field: 'y', op: 'exists'}]}]})).toBe('');
        expect(errors({cases: [{port: 'a', value: 1}]})).toContain('needs the field of the Switch or rules of its own');
        expect(errors({field: 'x', cases: [{port: 'a', value: 1}, {port: 'A', value: 2}]})).toContain('used twice');
        expect(errors({field: 'x', cases: [{port: 'default', value: 1}]})).toContain('must not be empty or "default"');
        expect(errors({cases: [{port: 'a', rules: []}]})).toContain('at least one rule');
    });

    it('splits into parallel tokens and joins them in split order', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('split', 'Split', {field: 'items', as: 'item'})
        .entry('t', 'Set', {copy: {name: 'item.name'}, remove: ['items']})
        .entry('j', 'Join', {merge: 'array', key: 'done'})
        .entry('agg', 'Set', {keepOnly: ['done']})
        .entry('e', 'End')
        .edge('s.action>split').edge('split.item>t').edge('t.action>j').edge('split.empty>e').chain('j', 'agg', 'e')
        .build());

        const state = rt.runSync(rt.create('wf', {params: {items: [{name: 'a'}, {name: 'b'}, {name: 'c'}]}}));

        expect(state.status).toBe(ProcessStatus.ended);
        expect((state.result?.done as {name: string;}[]).map((p: {name: string;}): string => p.name)).toEqual(['a', 'b', 'c']);
        expect(state.joins).toEqual({});

        const empty = rt.runSync(rt.create('wf', {params: {items: []}}));

        expect(empty.result).toEqual({items: []});
    });

    it('splits 1,000 tokens over several runs (maxSteps slices), joins in order, unique token ids', async() => {
        const big = new WorkflowRuntime({limits: {maxSteps: 700}});

        big.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('split', 'Split', {field: 'list'})
        .entry('t', 'Set', {copy: {'out.v': 'item'}, values: {seen: true}})
        .entry('j', 'Join', {merge: 'array'})
        .entry('e', 'End')
        .edge('s.action>split').edge('split.item>t').edge('t.action>j').chain('j', 'e')
        .build());

        const state = big.create('wf', {params: {list: Array.from({length: 1000}, (_v: unknown, i: number): number => i)}});
        const ids = new Set<string>();

        big.runSync(state);
        expect(state.status).toBe(ProcessStatus.waiting);

        for (const token of state.tokens) {
            ids.add(token.id);
        }

        expect(ids.size).toBe(state.tokens.length);
        expect([...ids][0]).toMatch(/^[0-9a-f-]{36}\.[0-9a-z]+$/u);

        while (state.status === ProcessStatus.waiting) {
            big.runSync(state);
        }

        const items = state.result?.items as {item: number; seen: boolean; out: {v: number;};}[];

        expect(state.status).toBe(ProcessStatus.ended);
        expect(items.length).toBe(1000);
        expect(items.map((p) => p.out.v)).toEqual(Array.from({length: 1000}, (_v: unknown, i: number): number => i));
        expect(items.every((p) => p.seen)).toBe(true);
        expect(state.joins).toEqual({});
    });

    it('fans out a port with several edges and aggregates a field', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('x', 'Set', {values: {v: 1}})
        .entry('y', 'Set', {values: {v: 2}})
        .entry('agg', 'Aggregate', {field: 'v', as: 'all'})
        .entry('e', 'End')
        .edge('s.action>x').edge('s.action>y').edge('x.action>agg').edge('y.action>agg').chain('agg', 'e')
        .build());

        expect(rt.runSync(rt.create('wf')).result).toEqual({v: 1, all: [1, 2]});
    });

    it('join any cancels the other branches, rest continue absorbs them', () => {
        const build = (rest: string): void => {
            rt.loadDefinition(new Wf(`any-${rest}`)
            .entry('s', 'Start')
            .entry('fast', 'Set', {values: {winner: 'fast'}})
            .entry('slow', 'Wait', {seconds: 10})
            .entry('j', 'Join', {mode: 'any', merge: 'first', rest: rest})
            .entry('e', 'End')
            .edge('s.action>fast').edge('s.action>slow').edge('fast.action>j').edge('slow.action>j').chain('j', 'e')
            .build());
        };

        build('cancel');
        build('continue');

        const cancelled = rt.runSync(rt.create('any-cancel'));

        expect(cancelled.status).toBe(ProcessStatus.ended);
        expect(cancelled.result).toEqual({winner: 'fast'});

        const continued = rt.runSync(rt.create('any-continue'));

        expect(continued.status).toBe(ProcessStatus.waiting);
        expect(reasons(continued)).toEqual([StopReason.wait]);
        expect(continued.wakeAt).toBe(1_000_000 + 10_000);

        clock.advance(10_000);
        rt.runSync(continued);
        expect(continued.status).toBe(ProcessStatus.ended);
        expect(continued.result).toEqual({winner: 'fast'});
    });

    it('join with timeout emits what arrived on port timeout', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('a', 'Set', {values: {v: 'a'}})
        .entry('w', 'Wait', {event: 'never'})
        .entry('j', 'Join', {timeout: 5000, merge: 'array'})
        .entry('ok', 'End').entry('late', 'Set', {values: {late: true}}).entry('e', 'End', {terminate: true})
        .edge('s.action>a').edge('s.action>w').edge('a.action>j').edge('w.action>j')
        .edge('j.action>ok').edge('j.timeout>late').chain('late', 'e')
        .build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.status).toBe(ProcessStatus.waiting);
        expect(state.wakeAt).toBe(1_005_000);

        clock.advance(5000);
        rt.runSync(state);
        expect(state.result).toMatchObject({late: true, items: [{v: 'a'}]});
        expect(state.status).toBe(ProcessStatus.ended);
    });

    it('waits for time and for events, with event timeout', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start')
        .entry('w', 'Wait', {seconds: 60})
        .entry('ev', 'Wait', {event: 'paid', timeout: 3600})
        .entry('ok', 'Set', {values: {paid: true}})
        .entry('to', 'Set', {values: {paid: false}})
        .entry('e', 'End')
        .chain('s', 'w', 'ev', 'ok', 'e').edge('ev.timeout>to').chain('to', 'e')
        .build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.status).toBe(ProcessStatus.waiting);
        expect(state.tokens[0]).toMatchObject({entry: 'w', stop: {reason: StopReason.wait}});
        expect(state.wakeAt).toBe(1_060_000);

        rt.runSync(state);
        expect(state.tokens[0].entry).toBe('w');

        clock.advance(60_000);
        rt.runSync(state);
        expect(state.tokens[0]).toMatchObject({entry: 'ev', wait: {event: 'paid'}});

        // survives serialization
        const restored = JSON.parse(JSON.stringify(state)) as ProcessState;

        expect(rt.resume(restored, 'other')).toBe(0);
        expect(rt.resume(restored, 'paid', {amount: 5})).toBe(1);
        rt.runSync(restored);
        expect(restored.result).toEqual({amount: 5, paid: true});

        // no event: timeout port
        clock.advance(3_600_000);
        rt.runSync(state);
        expect(state.result).toEqual({paid: false});
    });

    it('jumps (Step.jump) and runs format 1 workflows converted to format 2', () => {
        resetManager();

        const def = WorkflowConverter.fromV1(buildSample().toJson());

        rt.loadDefinition(def);

        expect(rt.runSync(rt.create(def.id, {params: {status: 'paid', amount: 500}})).result?.trail).toEqual(['big']);
        expect(rt.runSync(rt.create(def.id, {params: {status: 'open', amount: 5}})).result).toEqual({status: 'open', total: 5});
    });
});

describe('WorkflowRuntime: stops, errors, limits', () => {
    let clock: Clock;
    let rt: ReturnType<typeof testRuntime>;

    beforeEach(() => {
        clock = manualClock();
        rt = testRuntime(clock);
    });

    it('stops a failing token visibly and retries it', () => {
        rt.loadDefinition(new Wf().entry('s', 'Start').entry('f', 'Flaky', {failures: 1, message: 'boom'}).entry('e', 'End').chain('s', 'f', 'e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.status).toBe(ProcessStatus.failed);
        expect(state.tokens[0]).toMatchObject({entry: 'f', stop: {reason: StopReason.error, message: 'boom', error: {name: 'Error'}}});

        expect(rt.retry(state)).toBe(1);
        rt.runSync(state);
        expect(state.status).toBe(ProcessStatus.ended);
        expect(() => rt.retry(state, 'nope')).toThrow(RuntimeException);
    });

    it('applies retry settings and the error port', () => {
        rt.loadDefinition(new Wf('retry0').entry('s', 'Start').entry('f', 'Flaky', {failures: 2}, {retry: {max: 2, delay: 0}}).entry('e', 'End').chain('s', 'f', 'e').build());
        rt.loadDefinition(new Wf('retry1').entry('s', 'Start').entry('f', 'Flaky', {failures: 1}, {retry: {max: 3, delay: 1000, backoff: 2}}).entry('e', 'End').chain('s', 'f', 'e').build());
        rt.loadDefinition(new Wf('port')
        .entry('s', 'Start').entry('f', 'Flaky', {message: 'bad'}, {onError: EntryOnError.port}).entry('e', 'End')
        .chain('s', 'f').edge('f.error>e').build());

        expect(rt.runSync(rt.create('retry0')).status).toBe(ProcessStatus.ended);

        const delayed = rt.runSync(rt.create('retry1'));

        expect(delayed.tokens[0]).toMatchObject({attempt: 1, stop: {reason: StopReason.wait, message: 'retry 1/3'}, wait: {until: 1_001_000, port: null}});
        clock.advance(1000);
        rt.runSync(delayed);
        expect(delayed.status).toBe(ProcessStatus.ended);

        expect(rt.runSync(rt.create('port')).result).toEqual({error: {name: 'Error', message: 'bad'}});
    });

    it('throwOnError rethrows, failFast stops the other tokens', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start').entry('f', 'Flaky', {message: 'x'}).entry('w', 'Wait', {event: 'e'}).entry('e', 'End')
        .edge('s.action>f').edge('s.action>w').chain('f', 'e').chain('w', 'e').build());

        expect(() => rt.runSync(rt.create('wf'), undefined, {throwOnError: true})).toThrow('Entry error: x');

        const state = rt.runSync(rt.create('wf'), undefined, {failFast: true});

        expect(reasons(state)).toEqual([StopReason.error, StopReason.aborted]);
        expect(state.status).toBe(ProcessStatus.failed);
    });

    it('stops on a port without edge (Q3) and on a missing entry', () => {
        rt.loadDefinition(new Wf().entry('s', 'Start').entry('c', 'Condition', {field: 'x', op: 'exists'}).entry('e', 'End')
        .chain('s', 'c').edge('c.true>e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.tokens[0]).toMatchObject({entry: 'c', stop: {reason: StopReason['missing-port'], message: 'no edge for output port false'}});
        expect(state.status).toBe(ProcessStatus.waiting);

        rt.moveTo(state, state.tokens[0].id, 'e');
        rt.runSync(state);
        expect(state.status).toBe(ProcessStatus.ended);
    });

    it('guards max steps per run (resumed by the next run), max tokens and the deadline', () => {
        rt.loadDefinition(new Wf('loop').entry('s', 'Start').entry('a', 'NoOp').edge('s.action>a').edge('a.action>a').build());

        const looping = rt.runSync(rt.create('loop'), undefined, {limits: {maxSteps: 10}});

        expect(looping.stats.steps).toBe(10);
        expect(looping.tokens[0].stop).toMatchObject({reason: StopReason.guard, message: 'maxSteps'});
        expect(looping.wakeAt).toBe(clock.now());
        rt.runSync(looping, undefined, {limits: {maxSteps: 5}});
        expect(looping.stats).toMatchObject({steps: 5, stepsTotal: 15});

        rt.loadDefinition(new Wf('many').entry('s', 'Start').entry('sp', 'Split', {field: 'list'}).entry('e', 'End')
        .chain('s', 'sp').edge('sp.item>e').edge('sp.empty>e').build());

        const many = rt.runSync(rt.create('many', {params: {list: [1, 2, 3]}}), undefined, {limits: {maxTokens: 2}});

        expect(many.tokens[0].stop).toMatchObject({reason: StopReason.guard, message: 'maxTokens'});

        const late = rt.runSync(rt.create('loop'), undefined, {limits: {deadline: clock.now()}});

        expect(late.tokens[0].stop).toMatchObject({reason: StopReason.guard, message: 'deadline'});
        expect(late.stats.steps).toBe(0);
    });

    it('stops at breakpoints before and after an entry', () => {
        rt.loadDefinition(new Wf()
        .entry('s', 'Start').entry('a', 'TrailAction', {}, {breakpoint: EntryBreakpoint.before}, 'A')
        .entry('b', 'TrailAction', {}, {breakpoint: EntryBreakpoint.after}, 'B').entry('e', 'End')
        .chain('s', 'a', 'b', 'e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.tokens[0]).toMatchObject({entry: 'a', stop: {reason: StopReason.breakpoint, message: 'before "a"'}});
        rt.retry(state);
        rt.runSync(state);
        expect(state.tokens[0]).toMatchObject({entry: 'e', params: {trail: ['A', 'B']}, stop: {reason: StopReason.breakpoint, message: 'after "b"'}});
        rt.retry(state);
        rt.runSync(state);
        expect(state.status).toBe(ProcessStatus.ended);
    });

    it('takes the timeout port of an entry whose deadline passed', () => {
        rt.loadDefinition(new Wf().entry('s', 'Start')
        .entry('c', 'Equal', {checkField: 'a', checkValue: 'b'}, {deadline: 999})
        .entry('t', 'Set', {values: {timedOut: true}}).entry('e', 'End')
        .chain('s', 'c').edge('c.true>e').edge('c.false>e').edge('c.timeout>t').chain('t', 'e').build());

        expect(rt.runSync(rt.create('wf', {params: {a: 'b'}})).result).toEqual({a: 'b', timedOut: true});
    });

    it('runs async handlers with run(), runSync() refuses them, entry timeout', async() => {
        const real = testRuntime(manualClock());

        real.loadDefinition(new Wf().entry('s', 'Start').entry('a', 'AsyncTrail', {}, undefined, 'A').entry('e', 'End').chain('s', 'a', 'e').build());
        real.loadDefinition(new Wf('slow').entry('s', 'Start').entry('a', 'AsyncTrail', {ms: 200}, {timeout: 5}).entry('e', 'End').chain('s', 'a', 'e').build());

        const state = await real.run(real.create('wf'));

        expect(state.result).toEqual({trail: ['A']});

        const sync = real.create('wf');

        expect(() => real.runSync(sync)).toThrow(RuntimeException);
        expect(sync.tokens[0]).toMatchObject({entry: 'a', status: 'ready'});
        expect((await real.run(sync)).status).toBe(ProcessStatus.ended);

        const slow = await real.run(real.create('slow'));

        expect(slow.tokens[0].stop).toMatchObject({reason: StopReason.error, error: {name: 'TimeoutError'}});
    });

    it('rejects a second run of the same process while it runs', async() => {
        const real = testRuntime(manualClock());

        real.loadDefinition(new Wf().entry('s', 'Start').entry('a', 'AsyncTrail').entry('e', 'End').chain('s', 'a', 'e').build());

        const state = real.create('wf');
        const first = real.run(state);

        await expect(real.run(state)).rejects.toThrow('is running');
        await first;
        expect(state.status).toBe(ProcessStatus.ended);
    });
});

describe('WorkflowRuntime: sub-processes, cross-workflow edges, definition changes', () => {
    it('runs sub-workflows as child processes', async() => {
        const spawned: ProcessState[] = [];
        const rt = testRuntime(manualClock(), {onSpawn: (child: ProcessState): void => {
            spawned.push(child);
        }});

        rt.loadDefinition(new Wf('child').entry('s', 'Start').entry('a', 'Set', {values: {child: true}}).entry('e', 'End').chain('s', 'a', 'e').build());
        rt.loadDefinition(new Wf('parent').entry('s', 'Start').entry('sub', 'SubWorkflow', {workflow: 'child', as: 'res'}).entry('e', 'End').chain('s', 'sub', 'e').build());
        rt.loadDefinition(new Wf('waits').entry('s', 'Start').entry('w', 'Wait', {event: 'x'}).entry('e', 'End').chain('s', 'w', 'e').build());
        rt.loadDefinition(new Wf('parent2').entry('s', 'Start').entry('sub', 'SubWorkflow', {workflow: 'waits'}).entry('e', 'End').chain('s', 'sub', 'e').build());

        const parent = rt.runSync(rt.create('parent', {params: {p: 1}}));

        expect(parent.result).toEqual({p: 1, res: {p: 1, child: true}});
        expect(spawned).toHaveLength(1);
        expect(spawned[0]).toMatchObject({workflow: 'child', parentId: parent.id, rootId: parent.id, status: ProcessStatus.ended});

        expect((await rt.run(rt.create('parent'))).status).toBe(ProcessStatus.ended);

        const waiting = rt.runSync(rt.create('parent2'));

        expect(waiting.tokens[0].stop?.message).toMatch(/is waiting: wait/u);
    });

    it('hands a token over to another workflow on a cross-workflow edge', () => {
        const spawned: ProcessState[] = [];
        const rt = testRuntime(manualClock(), {onSpawn: (child: ProcessState): void => {
            spawned.push(child);
        }});

        rt.loadDefinition(new Wf('other').entry('os', 'Start').entry('oa', 'Set', {values: {other: true}}).entry('oe', 'End').chain('os', 'oa', 'oe').build());

        const def = new Wf('main').entry('s', 'Start').build();

        def.edges.push({from: {entry: 's', port: 'action'}, target: {entry: 'oa'}});
        rt.loadDefinition(def);

        const main = rt.runSync(rt.create('main', {params: {m: 1}}));

        expect(main.status).toBe(ProcessStatus.ended);
        expect(spawned[0]).toMatchObject({workflow: 'other', parentId: main.id, result: {m: 1, other: true}});

        const missing = new Wf('lost').entry('s', 'Start').build();

        missing.edges.push({from: {entry: 's', port: 'action'}, target: {entry: 'nowhere'}});
        rt.loadDefinition(missing);
        expect(rt.runSync(rt.create('lost')).tokens[0].stop?.reason).toBe(StopReason['node-missing']);
    });

    it('keeps a process on its version until it is adopted (A2), with mapping', () => {
        const rt = testRuntime(manualClock());
        const v1 = rt.loadDefinition(new Wf('wf', 1).entry('s', 'Start').entry('w', 'Wait', {event: 'go'}).entry('e', 'End').chain('s', 'w', 'e').build());
        const state = rt.runSync(rt.create('wf'));
        const v2 = rt.loadDefinition(new Wf('wf', 2).entry('s', 'Start').entry('w2', 'Wait', {event: 'go'}).entry('x', 'Set', {values: {v: 2}}).entry('e', 'End').chain('s', 'w2', 'x', 'e').build());

        expect(v1.hash).not.toBe(v2.hash);

        const check = rt.adoptCheck(state, v2);

        expect(check).toMatchObject({ok: false, from: 1, to: 2, tokens: [{entry: 'w', target: null, reason: 'missing'}]});
        expect(rt.adopt(state, v2).ok).toBe(false);
        expect(state.version).toBe(1);

        // still runs on version 1
        rt.resume(state, 'go');
        const copy = JSON.parse(JSON.stringify(state)) as ProcessState;

        rt.runSync(state);
        expect(state.result).toEqual({});

        // adopt with mapping
        const report = rt.adopt(copy, v2, {w: 'w2'});

        expect(report.ok).toBe(true);
        expect(copy).toMatchObject({version: 2, hash: v2.hash, tokens: [{entry: 'w2'}]});
        rt.runSync(copy);
        expect(copy.result).toEqual({v: 2});
    });

    it('autoAdopt follows the latest version, a changed definition with the same version is refused', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf('wf', 1).settings({autoAdopt: true}).entry('s', 'Start').entry('w', 'Wait', {event: 'go'}).entry('e', 'End').chain('s', 'w', 'e').build());

        const state = rt.runSync(rt.create('wf'));

        rt.loadDefinition(new Wf('wf', 2).settings({autoAdopt: true}).entry('s', 'Start').entry('w', 'Wait', {event: 'go'}).entry('x', 'Set', {values: {v: 2}}).entry('e', 'End').chain('s', 'w', 'x', 'e').build());
        rt.resume(state, 'go');
        rt.runSync(state);
        expect(state).toMatchObject({version: 2, result: {v: 2}});

        const other = rt.create('wf');

        rt.loadDefinition(new Wf('wf', 2).entry('s', 'Start').entry('e', 'End').chain('s', 'e').build());
        expect(() => rt.runSync(other)).toThrow(RuntimeException);
    });

    it('cancels tokens and processes', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf().entry('s', 'Start').entry('a', 'Wait', {event: 'a'}).entry('b', 'Wait', {event: 'b'}).entry('e', 'End')
        .edge('s.action>a').edge('s.action>b').chain('a', 'e').chain('b', 'e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.tokens).toHaveLength(2);
        rt.cancel(state, state.tokens[0].id);
        expect(state.tokens).toHaveLength(1);
        rt.cancel(state);
        expect(state.status).toBe(ProcessStatus.aborted);
    });

    it('records a trace with params on request', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf().entry('s', 'Start').entry('a', 'Set', {values: {x: 1}}).entry('e', 'End').chain('s', 'a', 'e').build());

        const plain = rt.runSync(rt.create('wf'));

        expect(plain.trace).toBeUndefined();

        const traced = rt.runSync(rt.create('wf'), undefined, {trace: 'params'});

        expect(traced.trace?.map((t: {entry: string; kind: string;}): string => `${t.entry}:${t.kind}`)).toEqual(['s:emit', 'a:emit', 'e:end']);
        expect(traced.trace?.[2].params).toEqual({x: 1});
    });

    it('traces by workflow setting: input and output params, split without output, run option wins', () => {
        const rt = testRuntime(manualClock());

        rt.loadDefinition(new Wf().settings({trace: TraceMode.params})
        .entry('s', 'Start').entry('a', 'Set', {values: {x: 1}}).entry('sp', 'Split', {field: 'list'})
        .entry('j', 'Join').entry('e', 'End')
        .chain('s', 'a').edge('a.action>sp').edge('sp.item>j').edge('sp.empty>e').chain('j', 'e').build());

        const state = rt.runSync(rt.create('wf', {params: {list: [1, 2]}}));
        const set = state.trace?.find((t: TraceRecord): boolean => t.entry === 'a');
        const split = state.trace?.find((t: TraceRecord): boolean => t.entry === 'sp');
        const end = state.trace?.find((t: TraceRecord): boolean => t.kind === 'end');

        expect(set?.params).toEqual({list: [1, 2]});
        expect(set?.output).toEqual({list: [1, 2], x: 1});
        expect(split?.ports).toEqual(['item', 'item']);
        expect(split?.output).toBeUndefined();
        expect(end?.output).toEqual(state.result);

        expect(rt.runSync(rt.create('wf', {params: {list: []}}), undefined, {trace: false}).trace).toBeUndefined();
    });

    it('keeps the newest trace records up to traceLimit', () => {
        const clock = manualClock();
        const rt = new WorkflowRuntime({handlers: testRuntime(clock).handlers, now: clock.now, traceLimit: 10});

        rt.loadDefinition(new Wf().settings({trace: TraceMode.steps})
        .entry('s', 'Start').entry('sp', 'Split', {field: 'list'}).entry('a', 'NoOp').entry('j', 'Join').entry('e', 'End')
        .chain('s', 'sp').edge('sp.item>a').chain('a', 'j', 'e').edge('sp.empty>e').build());

        const state = rt.runSync(rt.create('wf', {params: {list: Array.from({length: 50}, (_: unknown, i: number): number => i)}}), undefined, {limits: {maxSteps: 1000}});

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.trace).toHaveLength(10);
        expect(state.trace?.at(-1)?.kind).toBe('end');
        expect(state.trace?.[0].params).toBeUndefined();
    });
});

describe('ParamPath', () => {
    it('reads and writes paths without mutating', () => {
        const data = {a: {b: [{c: 1}, {c: 2}]}};

        expect(ParamPath.get(data, 'a.b[1].c')).toBe(2);
        expect(ParamPath.get(data, 'a.b.0.c')).toBe(1);
        expect(ParamPath.get(data, 'a.x.y')).toBeUndefined();
        expect(ParamPath.has(data, 'a.b')).toBe(true);

        const set = ParamPath.set(data, 'a.b[0].d', 5);

        expect(set).toEqual({a: {b: [{c: 1, d: 5}, {c: 2}]}});
        expect(data.a.b[0]).toEqual({c: 1});
        expect(ParamPath.remove(data, 'a.b[0]')).toEqual({a: {b: [{c: 2}]}});
        expect(ParamPath.set({}, 'x.y', 1)).toEqual({x: {y: 1}});
        expect(() => ParamPath.get(data, 'a.__proto__')).toThrow('forbidden');
    });
});