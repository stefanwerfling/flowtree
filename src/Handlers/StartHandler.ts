// New: basic entry Start (process trigger)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Start - first entry of a process, passes the params on port action.
 */
export class StartHandler implements EntryHandler<Record<string, unknown>> {

    public readonly type = 'Start';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly start = true;

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

}