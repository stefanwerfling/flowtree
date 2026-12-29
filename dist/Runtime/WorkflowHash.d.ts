import type { WorkflowDefinition } from '../Schemas/index.js';
export declare class WorkflowHash {
    static of(def: WorkflowDefinition): string;
    static canonical(value: unknown): string;
    static cyrb53(str: string, seed: number): string;
}
