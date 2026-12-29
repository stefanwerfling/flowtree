import {describe, expect, it} from 'vitest';
import {
    type EntryHandler,
    EntryHandlerRegistry,
    EntryOnError,
    type ExecutionRouter,
    MemoryCredentialProvider,
    type NodeInfo,
    PlacementRouter,
    Ports,
    Protocol,
    ProcessStatus,
    registerBasicHandlers,
    type RemoteExecutor,
    type RemoteStepRequest,
    type RemoteStepResult,
    type RouteDecision,
    type RunContext,
    Step,
    StepExecutor,
    type StepInfo,
    type StepResult,
    StepResultCodec,
    StopReason,
    TokenStatus,
    WorkflowRuntime
} from '../../src/index.js';
import {manualClock, Wf} from './runtimeHelpers.js';

/**
 * Upper-cases params.text, needs credential "key" (only registered on the remote node).
 */
const upperHandler: EntryHandler<{suffix?: string;}> = {
    type: 'Upper',
    version: 1,
    credentials: [{name: 'key', type: 'api', required: false}],
    outputs: () => [{name: Ports.ACTION}],
    run: async(ctx: RunContext, params: Record<string, unknown>, config: {suffix?: string;}): Promise<StepResult> => {
        if (params.fail === true) {
            throw new Error('remote boom');
        }

        const key = ctx.credentials.has('key') ? (await ctx.credentials.get('key')).reveal<string>() : '-';

        return Step.next(Ports.ACTION, {
            ...params,
            text: `${String(params.text).toUpperCase()}${config.suffix ?? ''}`,
            key: key,
            remote: ctx.remote,
            seen: ctx.global.get('g') ?? null
        });
    }
};

const remoteNode = (): StepExecutor => new StepExecutor({
    node: 'b',
    handlers: registerBasicHandlers(new EntryHandlerRegistry()).register(upperHandler),
    credentials: new MemoryCredentialProvider([{id: 'k1', type: 'api', value: 'secret-b'}])
});

const router = (): PlacementRouter => new PlacementRouter({
    self: 'a',
    nodes: (): NodeInfo[] => [
        {id: 'a', handlers: {Start: [1], End: [1]}, credentials: [], labels: {}, load: 0},
        {id: 'b', handlers: {Upper: [1]}, credentials: ['k1'], labels: {}, load: 0}
    ]
});

const definition = (settings?: {onError?: EntryOnError;}): ReturnType<Wf['build']> => {
    const wf = new Wf().entry('s', 'Start').entry('u', 'Upper', {suffix: '!'}, settings).entry('e', 'End').chain('s', 'u', 'e');

    if (settings?.onError === EntryOnError.port) {
        wf.entry('err', 'End', {}).edge('u.error>err');
    }

    const def = wf.build();

    def.entries[1].credentials = {key: {id: 'k1', type: 'api'}};

    return def;
};

const runtime = (remote: RemoteExecutor, extra: {remoteGlobal?: 'all';} = {}): WorkflowRuntime => {
    const r = router();
    let id = 0;

    return new WorkflowRuntime({
        nodeId: 'a',
        router: r,
        capabilities: r,
        remote: remote,
        now: manualClock().now,
        idGenerator: (): string => `id${++id}`,
        ...extra
    });
};

describe('StepResultCodec', () => {
    it('round-trips all step kinds', () => {
        const results: StepResult[] = [
            Step.next('a', {x: 1}),
            Step.split({port: 'item', params: {i: 0}}, {port: 'item'}),
            Step.wait({event: 'paid', until: 5, timeoutPort: 'timeout', rerun: true}),
            Step.end({r: 1}, true),
            Step.jump('e', {y: 2})
        ];

        for (const result of results) {
            const decoded = StepResultCodec.fromData(JSON.parse(JSON.stringify(StepResultCodec.toData(result))));

            expect(StepResultCodec.toData(decoded)).toEqual(StepResultCodec.toData(result));
        }
    });
});

describe('StepExecutor', () => {
    it('validates requests and never throws', async() => {
        const result = await remoteNode().execute({protocol: Protocol.VERSION, request: 'r1', process: 'p'});

        expect(result).toMatchObject({request: 'r1', process: 'p', node: 'b', error: {name: 'ModelException'}});
        expect(result.result).toBeUndefined();

        const old = await remoteNode().execute({protocol: 99});

        expect(old.error?.name).toBe('ModelException');
    });
});

describe('Remote execution', () => {
    it('compiles remote-only entries with a capability index and refuses without router', () => {
        const rt = runtime({});

        expect(rt.loadDefinition(definition()).entries[1].type).toBe('Upper');
        expect(() => new WorkflowRuntime().loadDefinition(definition())).toThrow('unknown entry type "Upper"');
    });

    it('runs a step on another node inline (call), credentials resolved there', async() => {
        const node = remoteNode();
        const requests: RemoteStepRequest[] = [];
        const rt = runtime({
            call: async(target: string, request: RemoteStepRequest): Promise<RemoteStepResult> => {
                expect(target).toBe('b');
                requests.push(request);
                return node.execute(JSON.parse(JSON.stringify(request)));
            }
        });

        rt.loadDefinition(definition());

        const state = rt.create('wf', {params: {text: 'hi'}});

        state.global.g = 'not sent';
        await rt.run(state);

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toEqual({text: 'HI!', key: 'secret-b', remote: true, seen: null});
        expect(requests[0]).toMatchObject({owner: 'a', entry: {id: 'u', type: 'Upper', credentials: {key: {id: 'k1', type: 'api'}}}, global: {}});
        expect(JSON.stringify(requests)).not.toContain('secret-b');
    });

    it('sends global data with remoteGlobal all (read-only there)', async() => {
        const node = remoteNode();
        const rt = runtime({call: async(_t: string, request: RemoteStepRequest): Promise<RemoteStepResult> => node.execute(request)}, {remoteGlobal: 'all'});

        rt.loadDefinition(definition());

        const state = rt.create('wf', {params: {text: 'x'}});

        state.global.g = 42;
        await rt.run(state);
        expect(state.result?.seen).toBe(42);
    });

    it('applies remote errors like local ones (error port)', async() => {
        const node = remoteNode();
        const rt = runtime({call: async(_t: string, request: RemoteStepRequest): Promise<RemoteStepResult> => node.execute(request)});

        rt.loadDefinition(definition({onError: EntryOnError.port}));

        const state = await rt.run(rt.create('wf', {params: {text: 'x', fail: true}}));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toMatchObject({error: {message: 'remote boom'}});
    });

    it('stops the token remote with execute(), complete() continues it', async() => {
        const node = remoteNode();
        const sent: RemoteStepRequest[] = [];
        const cancelled: string[] = [];
        const rt = runtime({
            execute: async(_t: string, request: RemoteStepRequest): Promise<void> => {
                sent.push(request);
            },
            cancel: async(_t: string, request: string): Promise<void> => {
                cancelled.push(request);
            }
        });

        rt.loadDefinition(definition());

        const state = await rt.run(rt.create('wf', {params: {text: 'later'}}));

        expect(state.status).toBe(ProcessStatus.waiting);
        expect(state.tokens[0]).toMatchObject({entry: 'u', status: TokenStatus.stopped, stop: {reason: StopReason.remote}, remote: {node: 'b', request: sent[0].request}});

        const answer = await node.execute(sent[0]);

        expect(rt.complete(state, {...answer, request: 'other'})).toBe(false);
        expect(rt.complete(state, answer)).toBe(true);
        expect(rt.complete(state, answer)).toBe(false);

        await rt.run(state);
        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result?.text).toBe('LATER!');

        const second = await rt.run(rt.create('wf', {params: {text: 'x'}}));

        rt.cancel(second);
        expect(cancelled).toEqual([sent[1].request]);
    });

    it('stops with node-missing when no node can run the step or the dispatch fails', async() => {
        const none: ExecutionRouter = {route: (_s: StepInfo): RouteDecision => ({target: 'none', reason: 'nobody'})};
        const rt = new WorkflowRuntime({router: none, capabilities: router()});

        rt.loadDefinition(definition());

        const state = await rt.run(rt.create('wf'));

        expect(state.tokens[0].stop).toMatchObject({reason: StopReason['node-missing'], message: 'nobody'});

        const failing = runtime({
            execute: async(): Promise<void> => {
                throw new Error('offline');
            }
        });

        failing.loadDefinition(definition());

        const lost = await failing.run(failing.create('wf'));

        expect(lost.tokens[0]).toMatchObject({remote: null, stop: {reason: StopReason.error, message: 'dispatch failed: offline'}});
    });
});