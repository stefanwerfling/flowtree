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

/**
 * Merge limits, later ones win, undefined values are skipped.
 * @param {Partial<Limits>[]} parts
 * @returns {Limits}
 */
export const mergeLimits = (...parts: (Partial<Limits> | undefined)[]): Limits => {
    const limits: Limits = {...DEFAULT_LIMITS};

    for (const part of parts) {
        if (part === undefined) {
            continue;
        }

        if (part.maxSteps !== undefined) {
            limits.maxSteps = part.maxSteps;
        }

        if (part.maxRunTime !== undefined) {
            limits.maxRunTime = part.maxRunTime;
        }

        if (part.maxTokens !== undefined) {
            limits.maxTokens = part.maxTokens;
        }

        if (part.deadline !== undefined) {
            limits.deadline = part.deadline;
        }
    }

    return limits;
};