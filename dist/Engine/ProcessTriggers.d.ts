import type { Logger } from '../Core/Logger/Logger.js';
import type { CreateOptions } from '../Runtime/RuntimeOptions.js';
import { type ProcessState, type WorkflowDefinition } from '../Schemas/index.js';
export type TriggerInfo = {
    workflow: string;
    version: number;
    entry: string;
    type: string;
    tenant: string | null;
    next: number | null;
};
export type TriggerStart = (workflowId: string, options: CreateOptions) => Promise<ProcessState>;
type Registered = TriggerInfo & {
    config: Record<string, unknown>;
};
export declare class ProcessTriggers {
    protected readonly _start: TriggerStart;
    protected readonly _logger: Logger;
    protected readonly _now: () => number;
    static readonly SOURCE_SCHEDULE = "schedule";
    static readonly SOURCE_ERROR = "error";
    protected _workflows: Map<string, Registered[]>;
    protected _versions: Map<string, number>;
    constructor(_start: TriggerStart, _logger: Logger, _now?: () => number);
    register(definition: WorkflowDefinition): boolean;
    unregister(workflowId: string): void;
    list(): TriggerInfo[];
    tick(now?: number): Promise<number>;
    failed(state: ProcessState): Promise<number>;
}
export {};
