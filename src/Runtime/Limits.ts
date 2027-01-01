// New: limits of the token runtime

/**
 * Limits of a process run.
 */
export type Limits = {

    /**
     * Steps per run.
     */
    maxSteps: number;

    /**
     * Ms per run.
     */
    maxRunTime: number;

    /**
     * Tokens per process.
     */
    maxTokens: number;

    /**
     * Unix ms per process (null = none).
     */
    deadline: number | null;
};

/**
 * Defaults.
 */
export const DEFAULT_LIMITS: Readonly<Limits> = {
    maxSteps: 250,
    maxRunTime: 60_000,
    maxTokens: 10_000,
    deadline: null
};