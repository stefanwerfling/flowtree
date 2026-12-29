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
};
export type StepResult = {
    kind: 'emit';
    outputs: readonly Emit[];
    split?: boolean;
} | {
    kind: 'wait';
    wait: WaitOptions;
} | {
    kind: 'end';
    params?: Params;
    terminate?: boolean;
} | {
    kind: 'jump';
    entry: string;
    params?: Params;
};
export declare const Step: {
    next: (port?: string, params?: Params) => StepResult;
    split: (...outputs: Emit[]) => StepResult;
    wait: (wait?: WaitOptions) => StepResult;
    end: (params?: Params, terminate?: boolean) => StepResult;
    jump: (entry: string, params?: Params) => StepResult;
};
