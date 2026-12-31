// New: basic entry NoOp
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * NoOp - passes the params on port action (also usable as merge point of branches).
 */
export class NoOpHandler implements EntryHandler<Record<string, unknown>> {

    public readonly type = 'NoOp';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly docs = [
        'Does nothing and passes the params on. Useful as a join point or placeholder.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

}