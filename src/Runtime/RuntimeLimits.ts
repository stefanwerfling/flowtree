// New: merging of the limits of the token runtime
import {DEFAULT_LIMITS, type Limits} from './Limits.js';

/**
 * RuntimeLimits - combines the limits of the runtime, the workflow and a run.
 */
export class RuntimeLimits {

    /**
     * Merge limits, later ones win, undefined values are skipped.
     * @param {Partial<Limits>[]} parts
     * @returns {Limits}
     */
    public static merge(...parts: (Partial<Limits> | undefined)[]): Limits {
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
    }

}