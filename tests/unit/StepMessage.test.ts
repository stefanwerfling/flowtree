// New: a note of a step (Step.next message) in the trace and through the protocol codec
import {describe, expect, it} from 'vitest';
import {EntryHandlerRegistry, type EntryHandler, Ports, ProcessStatus, registerBasicHandlers, Step, StepResultCodec, TraceMode, WorkflowRuntime} from '../../src/index.js';
import {manualClock, Wf} from './runtimeHelpers.js';

const noteHandler: EntryHandler<Record<string, unknown>> = {
    type: 'Note',
    version: 1,
    outputs: () => [{name: Ports.ACTION}],
    run: (_ctx, params) => Step.next(Ports.ACTION, params, 'hello from the step')
};

describe('Step message', () => {
    it('goes into the trace record of the step', () => {
        const clock = manualClock();
        const rt = new WorkflowRuntime({handlers: registerBasicHandlers(new EntryHandlerRegistry()).register(noteHandler), now: clock.now});

        rt.loadDefinition(new Wf().settings({trace: TraceMode.steps}).entry('s', 'Start').entry('n', 'Note').entry('e', 'End').chain('s', 'n', 'e').build());

        const state = rt.runSync(rt.create('wf'));

        expect(state.status).toBe(ProcessStatus.ended);
        expect(state.trace?.find((t) => t.entry === 'n')?.message).toBe('hello from the step');
        expect(state.trace?.find((t) => t.entry === 's')?.message).toBeUndefined();
    });

    it('survives the protocol codec; an empty message is left out', () => {
        const result = Step.next(Ports.ACTION, {a: 1}, 'note');

        expect(StepResultCodec.fromData(StepResultCodec.toData(result))).toEqual({kind: 'emit', outputs: [{port: 'action', params: {a: 1}}], split: false, message: 'note'});
        expect(Step.next(Ports.ACTION, {a: 1}, '')).toEqual({kind: 'emit', outputs: [{port: 'action', params: {a: 1}}]});
    });
});