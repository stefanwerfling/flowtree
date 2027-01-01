export type Limits = {
    maxSteps: number;
    maxRunTime: number;
    maxTokens: number;
    deadline: number | null;
};
export declare const DEFAULT_LIMITS: Readonly<Limits>;
