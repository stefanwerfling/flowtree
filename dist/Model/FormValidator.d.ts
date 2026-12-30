import { type FormField, type FormSpec, type TaskFieldError } from '../Schemas/index.js';
export type FormValidation = {
    ok: boolean;
    values: Record<string, unknown>;
    errors: TaskFieldError[];
};
export type FormValidateOptions = {
    required?: boolean;
};
export declare class FormValidator {
    static readonly KEY: RegExp;
    static check(spec: FormSpec): string[];
    static validate(spec: FormSpec, input: Readonly<Record<string, unknown>>, options?: FormValidateOptions): FormValidation;
    static coerce(field: FormField, raw: unknown): {
        value?: unknown;
        error?: string;
    };
    static empty(field: FormField, value: unknown): boolean;
    static equal(a: unknown, b: unknown): boolean;
    protected static _text(field: FormField, raw: unknown): {
        value?: unknown;
        error?: string;
    };
    protected static _number(field: FormField, raw: unknown): {
        value?: unknown;
        error?: string;
    };
    protected static _date(field: FormField, raw: unknown): {
        value?: unknown;
        error?: string;
    };
    protected static _multi(field: FormField, raw: unknown): {
        value?: unknown;
        error?: string;
    };
    protected static _option(field: FormField, value: string): boolean;
}
