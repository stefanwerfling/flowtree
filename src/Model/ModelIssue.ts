// New: finding type of the model validation

/**
 * A validation finding with the path of the value, e.g. "entries[2].settings.retry.max" ("" = root).
 */
export type ModelIssue = {
    path: string;
    message: string;
};

/**
 * Result of a model validation.
 */
export type ModelResult<T> = {ok: true; value: T;} | {ok: false; errors: ModelIssue[];};