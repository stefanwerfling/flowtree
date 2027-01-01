// New: tests of the in-memory SPI defaults (store, queue, routers, credentials, Secret)
import {inspect} from 'node:util';
import {describe, expect, it} from 'vitest';
import {
    type CredentialRef,
    type CredentialScope,
    type ExecutionJob,
    MemoryCredentialProvider,
    MemoryExecutionQueue,
    MemoryProcessStore,
    type NodeInfo,
    PlacementMode,
    PlacementRouter,
    type ProcessState,
    ProcessStatus,
    Secret,
    type StepInfo,
    StoreException,
    StopReason
} from '../../src/index.js';
import {manualClock, testRuntime, Wf} from './runtimeHelpers.js';

const scope: CredentialScope = {node: 'n1', tenant: 't1', process: 'p', workflow: 'wf', entry: 'e'};

describe('Secret and credentials', () => {
    it('never serializes the value', () => {
        const secret = new Secret({password: 'hunter2'});

        expect(JSON.stringify({s: secret})).toBe('{"s":"[redacted]"}');
        expect(String(secret)).toBe('[redacted]');
        expect(`${secret}`).toBe('[redacted]');
        expect(inspect({s: secret})).not.toContain('hunter2');
        expect(secret.reveal<{password: string;}>().password).toBe('hunter2');
    });

    it('resolves matching id + type and allowed tenants, with audit', async() => {
        const audit: [string, boolean][] = [];
        const vault = new MemoryCredentialProvider([
            {id: 'smtp-main', type: 'smtp', value: 'pw'},
            {id: 'erp', type: 'oauth2', value: 'tok', tenants: ['t2']}
        ], (ref: CredentialRef, _scope: CredentialScope, granted: boolean): void => {
            audit.push([ref.id, granted]);
        });

        expect(vault.has({id: 'smtp-main', type: 'smtp'})).toBe(true);
        expect(vault.has({id: 'smtp-main', type: 'imap'})).toBe(false);
        expect((await vault.resolve({id: 'smtp-main', type: 'smtp'}, scope)).reveal()).toBe('pw');
        await expect(vault.resolve({id: 'erp', type: 'oauth2'}, scope)).rejects.toThrow('not available on node "n1"');
        expect(audit).toEqual([['smtp-main', true], ['erp', false]]);
        expect(vault.list()).toEqual([{id: 'smtp-main', type: 'smtp'}, {id: 'erp', type: 'oauth2'}]);
    });

    it('gives handlers their credentials via ctx.credentials, state stays clean', async() => {
        const rt = testRuntime(manualClock());
        const runtime = new (rt.constructor as typeof import('../../src/index.js').WorkflowRuntime)({
            handlers: rt.handlers,
            credentials: new MemoryCredentialProvider([{id: 'smtp-main', type: 'smtp', value: 'hunter2'}]),
            nodeId: 'n1'
        });

        runtime.handlers.register({
            type: 'Mail',
            version: 1,
            credentials: [{name: 'smtp', type: 'smtp', required: true}],
            outputs: () => [{name: 'action'}],
            run: async(ctx, params) => {
                const secret = await ctx.credentials.get('smtp');

                return {kind: 'emit', outputs: [{port: 'action', params: {...params, sent: secret.reveal<string>().length, secret: secret}}]};
            }
        });

        const def = new Wf().entry('s', 'Start').entry('m', 'Mail').entry('e', 'End').chain('s', 'm', 'e').build();

        expect(() => runtime.loadDefinition(def)).toThrow('credential "smtp" (smtp) is required');

        def.entries[1].credentials = {smtp: {id: 'smtp-main', type: 'smtp'}};
        runtime.loadDefinition(def);

        const state = await runtime.run(runtime.create('wf'), undefined, {trace: 'params'});

        expect(state.result?.sent).toBe(7);
        expect(JSON.stringify(state)).not.toContain('hunter2');

        const v2 = JSON.parse(JSON.stringify(def)) as typeof def;

        v2.entries[1].credentials = {smtp: {id: 'unknown', type: 'smtp'}};
        v2.version = 2;
        runtime.loadDefinition(v2);

        const failed = await runtime.run(runtime.create('wf'));

        expect(failed.tokens[0].stop).toMatchObject({reason: StopReason.error, message: 'credential "unknown" (smtp) is not available on node "n1"'});
    });
});

describe('MemoryProcessStore', () => {
    const rt = testRuntime(manualClock());

    rt.loadDefinition(new Wf().entry('s', 'Start').entry('w', 'Wait', {seconds: 10}).entry('e', 'End').chain('s', 'w', 'e').build());

    it('saves with revision check and returns copies', async() => {
        const store = new MemoryProcessStore();
        const state = rt.create('wf');

        await store.save(state);
        expect(state.revision).toBe(1);

        const copy = await store.load(state.id) as ProcessState;

        expect(copy).toEqual(state);
        copy.meta.x = 1;
        expect((await store.load(state.id))?.meta).toEqual({});

        await store.save(copy);
        await expect(store.save(state)).rejects.toThrow(StoreException);
        expect(await store.load('nope')).toBeNull();
    });

    it('finds by filter, counts and deletes with the root', async() => {
        const store = new MemoryProcessStore();
        const a = rt.runSync(rt.create('wf', {tenant: 't1'}));
        const b = rt.create('wf', {rootId: a.id, parentId: a.id});

        await store.save(a);
        await store.save(b);

        const ids = async(filter: object): Promise<string[]> => {
            const found: string[] = [];

            for await (const s of store.find(filter)) {
                found.push(s.id);
            }

            return found;
        };

        expect(await ids({status: ProcessStatus.waiting})).toEqual([a.id]);
        expect(await ids({status: [ProcessStatus.new, ProcessStatus.waiting]})).toEqual([a.id, b.id]);
        expect(await ids({entry: 'w', reason: StopReason.wait, tenant: 't1'})).toEqual([a.id]);
        expect(await ids({dueBefore: 1_000_000})).toEqual([b.id]);
        expect(await ids({dueBefore: 1_010_000})).toEqual([a.id, b.id]);
        expect(await store.count({parentId: a.id})).toBe(1);

        await store.delete(a.id);
        expect(await store.count({})).toBe(0);
    });

    it('leases exclusively until release or expiry', async() => {
        const clock = manualClock();
        const store = new MemoryProcessStore(clock.now);
        const lease = await store.lease('p1', 1000);

        expect(lease).not.toBeNull();
        expect(await store.lease('p1', 1000)).toBeNull();
        expect(await lease?.renew(5000)).toBe(true);
        clock.advance(2000);
        expect(await store.lease('p1', 1000)).toBeNull();
        await lease?.release();

        const second = await store.lease('p1', 1000);

        expect(second).not.toBeNull();
        expect(await lease?.renew(1000)).toBe(false);
        clock.advance(1001);
        expect(await store.lease('p1', 1000)).not.toBeNull();
    });

    it('keeps definition versions', async() => {
        const store = new MemoryProcessStore();

        await store.saveDefinition(new Wf('d', 1).entry('s', 'Start').build());
        await store.saveDefinition(new Wf('d', 3).entry('s', 'Start').build());

        expect((await store.loadDefinition('d'))?.version).toBe(3);
        expect((await store.loadDefinition('d', 1))?.version).toBe(1);
        expect(await store.loadDefinition('d', 2)).toBeNull();
        expect(await store.loadDefinition('x')).toBeNull();
    });
});

describe('MemoryExecutionQueue', () => {
    it('runs by priority, then FIFO, delayed jobs later, with concurrency', async() => {
        const queue = new MemoryExecutionQueue();
        const order: string[] = [];
        let active = 0;
        let maxActive = 0;

        await queue.enqueue({processId: 'late', reason: 'wake'}, {delayMs: 30});
        await queue.enqueue({processId: 'a', reason: 'start'});
        await queue.enqueue({processId: 'b', reason: 'start'});
        await queue.enqueue({processId: 'urgent', reason: 'start'}, {priority: 5});

        const consumer = await queue.consume(async(job: ExecutionJob): Promise<void> => {
            active++;
            maxActive = Math.max(maxActive, active);
            order.push(job.processId);
            await new Promise<void>((resolve: () => void): void => {
                setTimeout(resolve, 5);
            });
            active--;
        }, {concurrency: 2});

        await queue.idle();
        expect(order).toEqual(['urgent', 'a', 'b']);
        expect(maxActive).toBe(2);

        await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 40);
        });
        await queue.idle();
        expect(order).toEqual(['urgent', 'a', 'b', 'late']);
        expect(queue.size()).toBe(0);
        await consumer.stop();
    });

    it('reports handler errors and continues', async() => {
        const errors: string[] = [];
        const queue = new MemoryExecutionQueue((e: unknown, job: ExecutionJob): void => {
            errors.push(`${job.processId}: ${String(e)}`);
        });
        const done: string[] = [];

        await queue.consume(async(job: ExecutionJob): Promise<void> => {
            if (job.processId === 'bad') {
                throw new Error('boom');
            }

            done.push(job.processId);
        });
        await queue.enqueue({processId: 'bad', reason: 'start'});
        await queue.enqueue({processId: 'good', reason: 'start'});
        await queue.idle();

        expect(errors).toEqual(['bad: Error: boom']);
        expect(done).toEqual(['good']);
    });
});

describe('PlacementRouter', () => {
    const node = (id: string, load: number, extra: Partial<NodeInfo> = {}): NodeInfo => ({
        id: id, handlers: {Mail: [1], Ocr: [1, 2]}, credentials: ['smtp'], labels: {}, load: load, ...extra
    });
    const step = (extra: Partial<StepInfo> = {}): StepInfo => ({
        workflow: 'wf', entry: 'e', type: 'Mail', typeVersion: 1, credentials: [], placement: null, local: true, ...extra
    });
    const ctx = {process: 'p', tenant: null};

    it('prefers this node, falls back to capable nodes (types, versions, credentials, draining)', () => {
        const router = new PlacementRouter({
            self: 'a',
            nodes: (): NodeInfo[] => [
                node('a', 0.9, {handlers: {Mail: [1]}, credentials: []}),
                node('b', 0.5, {labels: {region: 'eu'}}),
                node('c', 0.1, {draining: true}),
                node('d', 0.7, {labels: {region: 'eu', gpu: 'yes'}})
            ]
        });

        expect(router.route(step(), ctx)).toEqual({target: 'local'});
        expect(router.route(step({type: 'Ocr', typeVersion: 2}), ctx)).toEqual({target: 'node', node: 'b'});
        expect(router.route(step({credentials: [{id: 'smtp', type: 'smtp'}]}), ctx)).toEqual({target: 'node', node: 'b'});
        expect(router.route(step({placement: {mode: PlacementMode['least-loaded']}}), ctx)).toEqual({target: 'node', node: 'b'});
        expect(router.route(step({placement: {mode: PlacementMode.any}, type: 'Ocr'}), ctx)).toEqual({target: 'node', node: 'b'});
        expect(router.route(step({placement: {mode: PlacementMode.pinned, node: 'd'}}), ctx)).toEqual({target: 'node', node: 'd'});
        expect(router.route(step({placement: {mode: PlacementMode.label, labels: {gpu: 'yes'}}}), ctx)).toEqual({target: 'node', node: 'd'});
        expect(router.route(step({placement: {mode: PlacementMode['local-only']}, type: 'Ocr'}), ctx)).toMatchObject({target: 'none'});
        expect(router.route(step({type: 'Pdf'}), ctx)).toEqual({target: 'none', reason: 'no node can run Pdf v1'});
        expect(router.route(step({placement: {mode: PlacementMode.pinned, node: 'c'}}), ctx)).toMatchObject({target: 'none'});

        expect(router.has('Ocr', 2)).toBe(true);
        expect(router.has('Pdf', 1)).toBe(false);
    });

    it('treats an unlisted own node as capable for local handlers', () => {
        const router = new PlacementRouter({self: 'main', nodes: (): NodeInfo[] => [node('pool', 0.5)]});

        expect(router.route(step({type: 'Start'}), ctx)).toEqual({target: 'local'});
        expect(router.route(step({type: 'Start', local: false}), ctx)).toMatchObject({target: 'none'});
        expect(router.route(step({type: 'Ocr', local: false}), ctx)).toEqual({target: 'node', node: 'pool'});
    });
});