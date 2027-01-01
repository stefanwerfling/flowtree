import type { SchemaErrors } from 'vts';
import type { ModelIssue } from './ModelIssue.js';
export declare class SchemaIssues {
    static flatten(errors: SchemaErrors, path?: string): ModelIssue[];
}
