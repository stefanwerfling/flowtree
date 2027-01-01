import { DEFAULT_LIMITS } from './Limits.js';
export class RuntimeLimits {
    static merge(...parts) {
        const limits = { ...DEFAULT_LIMITS };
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
//# sourceMappingURL=RuntimeLimits.js.map