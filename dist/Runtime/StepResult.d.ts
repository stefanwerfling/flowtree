import type { TaskInfo } from '../Schemas/index.js';
import type { Params } from './Params.js';
export type Emit = {
    port: string;
    params?: Params;
};
export type WaitOptions = {
    params?: Params;
    until?: number;
    event?: string;
    port?: string;
    timeoutPort?: string;
    rerun?: boolean;
    task?: TaskInfo;
};
export type StepResult = {
    kind: 'emit';
    outputs: readonly Emit[];
    split?: boolean;
    message?: string;
} | {
    kind: 'wait';
    wait: WaitOptions;
} | {
    kind: 'end';
    params?: Params;
    terminate?: boolean;
    outcome?: string;
} | {
    kind: 'jump';
    entry: string;
    params?: Params;
};
export declare class Step {
    static next(port?: string, params?: Params, message?: string): StepResult;
    static split(...outputs: Emit[]): StepResult;
    static wait(wait?: WaitOptions): StepResult;
    static end(params?: Params, terminate?: boolean, outcome?: string): StepResult;
    static jump(entry: string, params?: Params): StepResult;
}
