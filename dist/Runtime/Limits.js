export const DEFAULT_LIMITS = {
    maxSteps: 250,
    maxRunTime: 60_000,
    maxTokens: 10_000,
    deadline: null
};
export const mergeLimits = (...parts) => {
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
};
//# sourceMappingURL=Limits.js.map