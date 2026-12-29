import { EntryRetry, PlacementHint, WorkflowDefinition } from '../Schemas/index.js';
import { type ModelIssue, type ModelResult } from './ModelIssue.js';
export declare class WorkflowDefinitionValidator {
    static readonly FORMAT = 2;
    static validate(data: unknown): ModelResult<WorkflowDefinition>;
    static assert(data: unknown): WorkflowDefinition;
    protected static _check(def: WorkflowDefinition): ModelIssue[];
    protected static _checkRetry(p: string, retry: EntryRetry, add: (path: string, message: string) => void, int: (path: string, value: number | undefined, min: number) => void): void;
    protected static _checkPlacement(p: string, placement: PlacementHint, add: (path: string, message: string) => void): void;
}
