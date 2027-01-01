// New: tests of ProcessEngine (store, queue, lease, resume, retry, adopt, sub-processes)
import {describe, expect, it} from 'vitest';
import {
    EngineException,
    MemoryExecutionQueue,
    MemoryProcessStore,
    ProcessEngine,
    ProcessStatus,
    StopReason
} from '../../src/index.js';
import {manualClock, testRegistry, Wf} from './runtimeHelpers.js';

const engine = (clock = manualClock()): {engine: ProcessEngine; store: MemoryProcessStore; queue: MemoryExecutionQueue; clock: typeof clock;} => {
    const store = new MemoryProcessStore(clock.now);
    const queue = new MemoryExecutionQueue();
    let id = 0;

    return {
        engine: new ProcessEngine({
            store: store,
            queue: queue,
            runtime: {handlers: testRegistry(), now: clock.now, idGenerator: (): string => `id${++id}`}
        }),
        store: store,
        queue: queue,
        clock: clock
    };
};

const approval = new Wf('approval').entry('s', 'Start').entry('w', 'Wait', {event: 'approved'}).entry('e', 'End').chain('s', 'w', 'e').build();

describe('ProcessEngine', () => {
    it('starts, stores, resumes by event and ends', async() => {
        const {engine: e, queue} = engine();

        await e.deploy(approval);
        await e.listen();

        const started = await e.start('approval', {params: {order: 7}});

        await queue.idle();

        const waiting = await e.get(started.id);

        expect(waiting?.status).toBe(ProcessStatus.waiting);
        expect(waiting?.tokens[0].stop?.reason).toBe(StopReason.wait);

        expect(await e.resume(started.id, 'other')).toBe(0);
        expect(await e.resume(started.id, 'approved', {by: 'anna'})).toBe(1);
        await queue.idle();

        const ended = await e.get(started.id);

        expect(ended?.status).toBe(ProcessStatus.ended);
        expect(ended?.result).toEqual({order: 7, by: 'anna'});
        await expect(e.start('missing')).rejects.toThrow(EngineException);
    });

    it('wakes due processes with tick()', async() => {
        const {engine: e, queue, clock} = engine();

        await e.deploy(new Wf('timer').entry('s', 'Start').entry('w', 'Wait', {seconds: 60}).entry('e', 'End').chain('s', 'w', 'e').build());
        await e.listen();

        const {id} = await e.start('timer');

        await queue.idle();
        expect(await e.tick()).toBe(0);

        clock.advance(61_000);
        expect(await e.tick()).toBe(1);
        await queue.idle();
        expect((await e.get(id))?.status).toBe(ProcessStatus.ended);
    });

    it('stores waiting children and resumes the parent when the child ends', async() => {
        const {engine: e, queue, store} = engine();

        await e.deploy(approval);
        await e.deploy(new Wf('parent').entry('s', 'Start').entry('sub', 'SubWorkflow', {workflow: 'approval', as: 'approval'}).entry('e', 'End')
        .chain('s', 'sub', 'e').build());
        await e.listen();

        const parent = await e.start('parent', {params: {order: 1}});

        await queue.idle();

        const children = [];

        for await (const child of store.find({parentId: parent.id})) {
            children.push(child);
        }

        expect(children).toHaveLength(1);
        expect(children[0].status).toBe(ProcessStatus.waiting);
        expect((await e.get(parent.id))?.tokens[0].wait?.event).toBe(`subprocess:${children[0].id}`);

        await e.resume(children[0].id, 'approved', {ok: true});
        await queue.idle();

        expect((await e.get(children[0].id))?.status).toBe(ProcessStatus.ended);

        const done = await e.get(parent.id);

        expect(done?.status).toBe(ProcessStatus.ended);
        expect(done?.result).toEqual({order: 1, approval: {order: 1, ok: true}});
    });

    it('loads the workflow of a sub-process from the store (after a restart)', async() => {
        const {engine: e, queue, store} = engine();

        // stored by another engine instance, not loaded in this runtime
        await store.saveDefinition(approval);
        await e.deploy(new Wf('parent').entry('s', 'Start').entry('sub', 'SubWorkflow', {workflow: 'approval'}).entry('e', 'End')
        .chain('s', 'sub', 'e').build());
        await e.listen();

        const parent = await e.start('parent');

        await queue.idle();

        const children = [];

        for await (const child of store.find({parentId: parent.id})) {
            children.push(child);
        }

        expect(children).toHaveLength(1);
        expect(children[0].status).toBe(ProcessStatus.waiting);
        expect((await e.get(parent.id))?.status).toBe(ProcessStatus.waiting);
    });

    it('fails the waiting parent step when the child is cancelled', async() => {
        const {engine: e, queue, store} = engine();

        await e.deploy(approval);
        await e.deploy(new Wf('parent').entry('s', 'Start').entry('sub', 'SubWorkflow', {workflow: 'approval'}).entry('e', 'End')
        .chain('s', 'sub', 'e').build());
        await e.listen();

        const parent = await e.start('parent');

        await queue.idle();

        const children = [];

        for await (const c of store.find({parentId: parent.id})) {
            children.push(c);
        }

        const [child] = children;

        await e.cancel(child.id);
        await queue.idle();

        const failed = await e.get(parent.id);

        expect(failed?.status).toBe(ProcessStatus.failed);
        expect(failed?.tokens[0].stop?.message).toMatch(/is aborted/u);
    });

    it('enqueues a leased process again instead of running it twice', async() => {
        const {engine: e, store} = engine();

        await e.deploy(approval);

        const state = await e.start('approval');
        const lease = await store.lease(state.id, 1000);

        expect(await e.runJob({processId: state.id, reason: 'start'})).toBeNull();
        await lease?.release();
        expect((await e.runJob({processId: state.id, reason: 'start'}))?.status).toBe(ProcessStatus.waiting);
    });

    it('loads older versions from the store and adopts', async() => {
        const {engine: e, queue} = engine();

        await e.deploy(approval);
        await e.listen();

        const {id} = await e.start('approval');

        await queue.idle();

        const v2 = new Wf('approval', 2).entry('s', 'Start').entry('w', 'Wait', {event: 'approved'}).entry('x', 'Set', {values: {v: 2}}).entry('e', 'End')
        .chain('s', 'w', 'x', 'e').build();

        await e.deploy(v2);

        expect((await e.adopt(id, 2, {}, true)).ok).toBe(true);
        expect((await e.get(id))?.version).toBe(1);
        expect((await e.adopt(id, 2)).ok).toBe(true);
        await e.resume(id, 'approved');
        await queue.idle();
        expect((await e.get(id))?.result).toEqual({v: 2});
    });
});