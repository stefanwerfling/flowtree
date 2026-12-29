import type { SchemaErrors } from 'vts';
export type ModelIssue = {
    path: string;
    message: string;
};
export type ModelResult<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    errors: ModelIssue[];
};
export declare const flattenSchemaErrors: (errors: SchemaErrors, path?: string) => ModelIssue[];
