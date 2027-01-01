// New: vts schema errors as model findings
import type {SchemaErrors} from 'vts';
import type {ModelIssue} from './ModelIssue.js';

/**
 * SchemaIssues - turns vts validation errors into ModelIssue findings.
 */
export class SchemaIssues {

    /**
     * Flatten vts errors ((string | {key: errors})[]) into path + message findings.
     * The per-option details of an `or`/enum mismatch (keys "schema...") are dropped, the summary message stays.
     * @param {SchemaErrors} errors
     * @param {string} path
     * @returns {ModelIssue[]}
     */
    public static flatten(errors: SchemaErrors, path: string = ''): ModelIssue[] {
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

                issues.push(...SchemaIssues.flatten(sub, kpath));
            }
        }

        return issues;
    }

}