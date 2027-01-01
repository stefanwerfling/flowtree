// New: tests of WorkflowCompiler (config checks, ports, edges, starts, credentials, join warnings)
import {describe, expect, it} from 'vitest';
import {
    CompileException,
    type EntryHandler,
    EntryOnError,
    Ports,
    ProcessStatus,
    type RunContext,
    Step,
    type StepResult,
    WorkflowCompiler,
    WorkflowHash
} from '../../src/index.js';
import {manualClock, testRegistry, testRuntime, Wf} from './runtimeHelpers.js';

const messages = (data: unknown): string[] => {
    const result = WorkflowCompiler.compile(data, testRegistry());

    return result.ok ? [] : result.errors.map((e: {path: string; message: string;}): string => `${e.path}: ${e.message}`);
};

describe('WorkflowCompiler', () => {
    it('compiles ports, targets and starts', () => {
        const result = WorkflowCompiler.compile(new Wf()
        .entry('s', 'Start').entry('c', 'Condition', {field: 'x', op: 'exists'}, {onError: EntryOnError.port}).entry('e', 'End')
        .edge('s.ACTION>c').edge('c.True>e').edge('c.false>e').edge('c.error>e').build(), testRegistry());

        expect(result.ok).toBe(true);

        const wf = result.ok ? result.workflow : null;

        expect(wf?.starts).toEqual([0]);
        expect(wf?.entries[0].out).toEqual({action: [{entry: 1, port: 'in'}]});
        expect(Object.keys(wf?.entries[1].out ?? {})).toEqual(['true', 'false', 'error']);
        expect(wf?.hash).toMatch(/^[0-9a-f]{28}$/u);
    });

    it('warns about a join with one incoming edge only without a split before it', () => {
        const warnings = (wf: Wf): string[] => {
            const result = WorkflowCompiler.compile(wf.build(), testRegistry());

            return result.ok ? result.warnings.map((w: {message: string;}): string => w.message) : ['not ok'];
        };

        expect(warnings(new Wf().entry('s', 'Start').entry('sp', 'Split', {field: 'items'}).entry('w', 'Set', {values: {x: 1}})
        .entry('j', 'Join').entry('e', 'End')
        .edge('s.action>sp').edge('sp.item>w').edge('sp.empty>e').edge('w.action>j').edge('j.action>e'))).toEqual([]);

        expect(warnings(new Wf().entry('s', 'Start').entry('j', 'Join').entry('e', 'End').chain('s', 'j', 'e')).join(' ')).toContain('only joins tokens of a split');
    });

    it('reports all findings at once', () => {
        expect(messages(new Wf()
        .entry('a', 'Nope')
        .entry('c', 'Condition', {field: 1, op: 'eq'})
        .entry('sw', 'Switch', {field: 'x', cases: []})
        .entry('e', 'End')
        .edge('sw.nothere>e').edge('sw.default>e.side')
        .build())).toEqual([
            'entries[0].type: unknown entry type "Nope"',
            'entries[1].config.field: not a string',
            'edges[0].from.port: entry "sw" (Switch) has no output port "nothere"',
            'edges[1].to.port: entry "e" (End) has no input port "side"',
            'entries: no start entry'
        ]);

        expect(messages({format: 2})[0]).toBe('id: missing required key');
        expect(() => WorkflowCompiler.assert(new Wf().entry('e', 'End').build(), testRegistry())).toThrow(CompileException);
        expect(messages(new Wf().entry('s', 'Start').entry('j', 'Join', {mode: 'count'}).build())).toEqual(['entries[1].config: count: expected an integer >= 1 for mode count']);
        expect(messages(new Wf().entry('s', 'Start').entry('x', 'Set', {values: {'a.__proto__': 1}}).build())[0]).toMatch(/forbidden key/u);
    });

    it('migrates configs of older handler versions and refuses unknown versions', () => {
        const registry = testRegistry();
        const v2: EntryHandler<{text: string;}> = {
            type: 'Greet',
            version: 2,
            outputs: () => [{name: Ports.ACTION}],
            migrate: (config: unknown): {text: string;} => ({text: `Hello ${(config as {name: string;}).name}`}),
            run: (_ctx: RunContext, params: Record<string, unknown>, config: {text: string;}): StepResult => Step.next(Ports.ACTION, {...params, text: config.text})
        };

        registry.register(v2);

        const def = new Wf().entry('s', 'Start').entry('g', 'Greet', {name: 'Bob'}).entry('e', 'End').chain('s', 'g', 'e').build();
        const result = WorkflowCompiler.compile(def, registry);

        expect(result.ok && result.migrations).toEqual([{entry: 'g', fromVersion: 1, toVersion: 2}]);

        const rt = testRuntime(manualClock());

        rt.handlers.register(v2);
        rt.loadDefinition(def);
        expect(rt.runSync(rt.create('wf')).result).toEqual({text: 'Hello Bob'});

        def.entries[1].typeVersion = 3;
        expect(WorkflowCompiler.compile(def, registry)).toMatchObject({ok: false, errors: [{message: 'no handler for "Greet" version 3 (registered: 2)'}]});
    });

    it('hashes only the executable part', () => {
        const a = new Wf().entry('s', 'Start').entry('e', 'End').chain('s', 'e').build();
        const b = new Wf().entry('s', 'Start', {}, undefined, 'renamed').entry('e', 'End').chain('s', 'e').build();

        b.name = 'other name';
        b.entries[0].ui = {x: 5};

        expect(WorkflowHash.of(a)).toBe(WorkflowHash.of(b));

        b.entries[1].config = {terminate: true};
        expect(WorkflowHash.of(a)).not.toBe(WorkflowHash.of(b));
    });

    it('jumps to an entry (Step.jump)', () => {
        const rt = testRuntime(manualClock());

        rt.handlers.register({
            type: 'JumpTo',
            version: 1,
            outputs: () => [],
            run: (_ctx: RunContext, params: Record<string, unknown>, config: {to: string;}): StepResult => Step.jump(config.to, {...params, jumped: true})
        });
        rt.loadDefinition(new Wf().entry('s', 'Start').entry('j', 'JumpTo', {to: 'e'}).entry('x', 'Set', {values: {skipped: false}}).entry('e', 'End')
        .chain('s', 'j').chain('x', 'e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.result).toEqual({jumped: true});
    });
});