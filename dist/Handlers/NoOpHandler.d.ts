import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class NoOpHandler implements EntryHandler<Record<string, unknown>> {
    readonly type = "NoOp";
    readonly version = 1;
    readonly category = "flow";
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    run(_ctx: RunContext, params: Params): StepResult;
}
