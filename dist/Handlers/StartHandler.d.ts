import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class StartHandler implements EntryHandler<Record<string, unknown>> {
    readonly type = "Start";
    readonly version = 1;
    readonly category = "flow";
    readonly start = true;
    outputs(): readonly PortDefinition[];
    run(_ctx: RunContext, params: Params): StepResult;
}
