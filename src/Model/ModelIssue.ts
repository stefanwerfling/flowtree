// New: finding type of the model validation
import type {SchemaErrors} from 'vts';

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

/**
 * Flatten vts errors ((string | {key: errors})[]) into path + message findings.
 * The per-option details of an `or`/enum mismatch (keys "schema...") are dropped, the summary message stays.
 * @param {SchemaErrors} errors
 * @param {string} path
 * @returns {ModelIssue[]}
 */
export const flattenSchemaErrors = (errors: SchemaErrors, path: string = ''): ModelIssue[] => {
    const issues: ModelIssue[] = [];
    const hasMessage = errors.some((e: SchemaErrors[number]): boolean => typeof e === 'string');

    for (const error of errors) {
        if (typeof error === 'string') {
            issues.push({path: path, message: error});
            continue;
        }

        for (const [key, sub] of Object.entries(error)) {
            if (hasMessage && key.startsWith('schema')) {
                continue;
            }

            let kpath: string;

            if ((/^\d+$/u).test(key)) {
                kpath = `${path}[${key}]`;
            } else {
                kpath = path === '' ? key : `${path}.${key}`;
            }

            issues.push(...flattenSchemaErrors(sub, kpath));
        }
    }

    return issues;
};