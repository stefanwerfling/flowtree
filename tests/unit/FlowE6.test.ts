// New: entries of E6 (Debug, GlobalData)
import {describe, expect, it} from 'vitest';
import {
    type CompileIssue,
    type CompileResult,
    type ILoggerHandler,
    Logger,
    LoggerLevel,
    type LoggerRecord,
    ProcessStatus,
    TraceMode,
    WorkflowCompiler,
    WorkflowParams,
    WorkflowRuntime
} from '../../src/index.js';
import {testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

/**
 * Error messages of a compile result.
 * @param {CompileResult} result
 * @returns {string[]}
 */
const errorsOf = (result: CompileResult): string[] => result.ok ? [] : result.errors.map((e: CompileIssue): string => e.message);

describe('E6: Debug', () => {
    it('logs the message, puts it into the trace and passes the params on', () => {
        const records: LoggerRecord[] = [];
        const handler: ILoggerHandler = {
            publish: (record: LoggerRecord): void => {
                records.push(record);
            }
        };
        const logger = Logger.getChildLogger('e6-debug');

        logger.addHandler(handler);

        const rt = new WorkflowRuntime({handlers: testRegistry(), logger: logger});

        rt.loadDefinition(new Wf('dbg')
        .entry('s', 'Start')
        .entry('d', 'Debug', {message: 'order {{ params.order }}', level: 'warning', params: true})
        .entry('e', 'End')
        .chain('s', 'd', 'e')
        .settings({trace: TraceMode.steps})
        .build());

        const state = rt.runSync(rt.create('dbg', {params: {order: 7}}));
        const trace = (state.trace ?? []).find((t) => t.entry === 'd');
        const logged = records.find((r) => r.message.includes('order 7'));

        expect(state.result).toEqual({order: 7});
        expect(trace?.message).toBe('order 7 {"order":7}');
        expect(logged?.level).toBe(LoggerLevel.WARNING);
        expect(logged?.message).toMatch(/^Debug dbg\/d \(/u);
    });

    it('needs a message or the params', () => {
        const result = WorkflowCompiler.compile(new Wf().entry('s', 'Start').entry('d', 'Debug', {message: ' '}).chain('s', 'd').build(), testRegistry());

        expect(errorsOf(result).join()).toMatch(/message: /u);
    });
});

describe('E6: GlobalData', () => {
    it('keeps a value across the branches of a Split', () => {
        const rt = testRuntime();

        rt.loadDefinition(new Wf('gd')
        .entry('s', 'Start')
        .entry('set', 'GlobalData', {mode: 'set', values: {customer: 'order.customer'}})
        .entry('strip', 'Fields', {remove: ['order']})
        .entry('split', 'Split', {field: 'items'})
        .entry('get', 'GlobalData', {mode: 'get', values: {customer: 'customer'}})
        .entry('join', 'Join')
        .entry('e', 'End')
        .chain('s', 'set', 'strip', 'split')
        .edge('split.item>get')
        .chain('get', 'join', 'e')
        .build());

        const state = rt.runSync(rt.create('gd', {params: {order: {customer: 'ACME'}, items: [1, 2]}}));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.global['data.customer']).toBe('ACME');
        expect(JSON.stringify(state.result)).toContain('"customer":"ACME"');
    });

    it('removes the param on get of a missing key and deletes keys', () => {
        const rt = testRuntime();

        rt.loadDefinition(new Wf('gd2')
        .entry('s', 'Start')
        .entry('set', 'GlobalData', {mode: 'set', values: {a: 'a', b: 'b'}})
        .entry('del', 'GlobalData', {mode: 'delete', values: {a: ''}})
        .entry('get', 'GlobalData', {mode: 'get', values: {a: 'a', b: 'copy'}})
        .entry('e', 'End')
        .chain('s', 'set', 'del', 'get', 'e')
        .build());

        const state = rt.runSync(rt.create('gd2', {params: {a: 1, b: {x: 2}}}));

        expect(state.result).toEqual({b: {x: 2}, copy: {x: 2}});
        expect(state.global['data.a']).toBeUndefined();
    });

    it('declares the params of get and checks the config', () => {
        const flow = WorkflowParams.analyze(new Wf('p')
        .entry('s', 'Start')
        .entry('get', 'GlobalData', {mode: 'get', values: {customer: 'customer'}})
        .entry('e', 'End')
        .chain('s', 'get', 'e')
        .build(), testRegistry());

        expect(flow.get('e')?.input.map((p) => p.path)).toContain('customer');

        const bad = WorkflowCompiler.compile(new Wf().entry('s', 'Start').entry('g', 'GlobalData', {mode: 'set', values: {'a b': 'x.__proto__'}}).chain('s', 'g').build(), testRegistry());

        expect(errorsOf(bad).join()).toMatch(/key "a b".*a b: /u);
        expect(errorsOf(WorkflowCompiler.compile(new Wf().entry('s', 'Start').entry('g', 'GlobalData', {mode: 'get', values: {}}).chain('s', 'g').build(), testRegistry())).join()).toMatch(/at least one key/u);
    });
});