// New: checks and validation of task forms (FormSpec), shared by the UserTask entry, servers and UIs
import {type FormField, FormFieldType, type FormSpec, type TaskFieldError} from '../Schemas/index.js';
import {ParamPath} from '../Runtime/ParamPath.js';

/**
 * Result of FormValidator.validate().
 */
export type FormValidation = {
    ok: boolean;

    /**
     * Coerced values of the visible, editable fields plus the defaults of read-only fields; unknown keys dropped.
     */
    values: Record<string, unknown>;
    errors: TaskFieldError[];
};

/**
 * Options of FormValidator.validate().
 */
export type FormValidateOptions = {

    /**
     * Check required fields, default true (false for outcomes like "reject").
     */
    required?: boolean;
};

/**
 * FormValidator - static checks of a FormSpec (check(), used by the compiler of UserTask) and validation of
 * submitted values (validate()):
 * - text / textarea / user: strings (numbers are converted), length min / max, pattern
 * - number: numbers or numeric strings, min / max
 * - boolean: booleans or "true" / "false"; missing = false; required = must be true
 * - date / datetime: Unix ms or a parsable date string -> Unix ms, min / max
 * - select / multiselect: values of the options; multiselect min / max = count
 * - info: display only, no value; file: not supported yet
 * - readOnly fields always get their default; hidden fields (visibleIf) are dropped and not required
 */
export class FormValidator {

    /**
     * Key syntax (dotted path).
     */
    public static readonly KEY = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/u;

    /**
     * Static issues of a form spec (empty = ok).
     * @param {FormSpec} spec
     * @returns {string[]}
     */
    public static check(spec: FormSpec): string[] {
        const issues: string[] = [];
        const keys = new Set<string>();

        for (const [i, field] of spec.fields.entries()) {
            const at = `fields[${i}]`;

            if (field.type !== FormFieldType.info && !FormValidator.KEY.test(field.key)) {
                issues.push(`${at}.key: "${field.key}" is not a key (letters, digits, _, $, dotted)`);
            }

            if (keys.has(field.key)) {
                issues.push(`${at}.key: "${field.key}" is used twice`);
            }

            keys.add(field.key);

            if (field.label.trim() === '' && field.type !== FormFieldType.info) {
                issues.push(`${at}.label: required`);
            }

            if (field.type === FormFieldType.file) {
                issues.push(`${at}.type: file fields are not supported yet`);
            }

            if (field.type === FormFieldType.select || field.type === FormFieldType.multiselect) {
                const values = (field.options ?? []).map((o): string => o.value);

                if (values.length === 0) {
                    issues.push(`${at}.options: a ${field.type} field needs options`);
                } else if (new Set(values).size !== values.length) {
                    issues.push(`${at}.options: values must be unique`);
                }
            }

            if (field.pattern !== undefined) {
                try {
                    RegExp(field.pattern, 'u');
                } catch {
                    issues.push(`${at}.pattern: not a valid regular expression`);
                }
            }

            if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
                issues.push(`${at}: min is greater than max`);
            }

            if (field.visibleIf !== undefined && !spec.fields.slice(0, i).some((f): boolean => f.key === field.visibleIf?.key)) {
                issues.push(`${at}.visibleIf.key: "${field.visibleIf.key}" is not a field before this one`);
            }
        }

        return issues;
    }

    /**
     * Validate submitted values.
     * @param {FormSpec} spec
     * @param {Record<string, unknown>} input
     * @param {FormValidateOptions} options
     * @returns {FormValidation}
     */
    public static validate(spec: FormSpec, input: Readonly<Record<string, unknown>>, options: FormValidateOptions = {}): FormValidation {
        let values: Record<string, unknown> = {};
        const errors = new Map<string, string>();
        const required = options.required !== false;

        for (const field of spec.fields) {
            if (field.type === FormFieldType.info) {
                continue;
            }

            // hidden by an earlier field: no value, not required
            if (field.visibleIf !== undefined && !FormValidator.equal(ParamPath.get(values, field.visibleIf.key), field.visibleIf.equals)) {
                continue;
            }

            const raw = field.readOnly === true ? field.default : ParamPath.get(input, field.key);
            const coerced = FormValidator.coerce(field, raw);

            if (coerced.error !== undefined) {
                errors.set(field.key, coerced.error);
                continue;
            }

            if (coerced.value !== undefined) {
                values = ParamPath.set(values, field.key, coerced.value);
            }

            if (required && field.required === true && FormValidator.empty(field, coerced.value)) {
                errors.set(field.key, 'Required');
            }
        }

        const list = [...errors].map(([key, message]): TaskFieldError => ({key: key, message: message}));

        return {ok: list.length === 0, values: values, errors: list};
    }

    /**
     * Coerce one value; undefined = no value.
     * @param {FormField} field
     * @param {unknown} raw
     * @returns {{value?: unknown; error?: string;}}
     */
    public static coerce(field: FormField, raw: unknown): {value?: unknown; error?: string;} {
        if (field.type === FormFieldType.boolean) {
            if (raw === undefined || raw === null || raw === '') {
                return {value: false};
            }

            if (typeof raw === 'boolean') {
                return {value: raw};
            }

            if (raw === 'true' || raw === 'false') {
                return {value: raw === 'true'};
            }

            return {error: 'Expected yes or no'};
        }

        if (raw === undefined || raw === null || raw === '' || (Array.isArray(raw) && raw.length === 0)) {
            return {};
        }

        switch (field.type) {
            case FormFieldType.text:
            case FormFieldType.textarea:
            case FormFieldType.user:
                return FormValidator._text(field, raw);

            case FormFieldType.number:
                return FormValidator._number(field, raw);

            case FormFieldType.date:
            case FormFieldType.datetime:
                return FormValidator._date(field, raw);

            case FormFieldType.select: {
                const value = typeof raw === 'number' ? String(raw) : raw;

                return typeof value === 'string' && FormValidator._option(field, value) ? {value: value} : {error: 'Not one of the choices'};
            }

            case FormFieldType.multiselect:
                return FormValidator._multi(field, raw);

            default:
                return {error: `${field.type} fields are not supported`};
        }
    }

    /**
     * Value is empty for the required check.
     * @param {FormField} field
     * @param {unknown} value
     * @returns {boolean}
     */
    public static empty(field: FormField, value: unknown): boolean {
        if (field.type === FormFieldType.boolean) {
            return value !== true;
        }

        return value === undefined || (Array.isArray(value) && value.length === 0);
    }

    /**
     * Values are equal (JSON).
     * @param {unknown} a
     * @param {unknown} b
     * @returns {boolean}
     */
    public static equal(a: unknown, b: unknown): boolean {
        return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    }

    /**
     * Text field.
     * @param {FormField} field
     * @param {unknown} raw
     * @returns {{value?: unknown; error?: string;}}
     * @protected
     */
    protected static _text(field: FormField, raw: unknown): {value?: unknown; error?: string;} {
        if (typeof raw !== 'string' && typeof raw !== 'number') {
            return {error: 'Expected a text'};
        }

        const value = String(raw);

        if (field.min !== undefined && value.length < field.min) {
            return {error: `At least ${field.min} characters`};
        }

        if (field.max !== undefined && value.length > field.max) {
            return {error: `At most ${field.max} characters`};
        }

        if (field.pattern !== undefined && !new RegExp(field.pattern, 'u').test(value)) {
            return {error: 'Invalid format'};
        }

        return {value: value};
    }

    /**
     * Number field.
     * @param {FormField} field
     * @param {unknown} raw
     * @returns {{value?: unknown; error?: string;}}
     * @protected
     */
    protected static _number(field: FormField, raw: unknown): {value?: unknown; error?: string;} {
        const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw.trim()) : raw;

        if (typeof value !== 'number' || !Number.isFinite(value)) {
            return {error: 'Expected a number'};
        }

        if (field.min !== undefined && value < field.min) {
            return {error: `At least ${field.min}`};
        }

        if (field.max !== undefined && value > field.max) {
            return {error: `At most ${field.max}`};
        }

        return {value: value};
    }

    /**
     * Date / datetime field.
     * @param {FormField} field
     * @param {unknown} raw
     * @returns {{value?: unknown; error?: string;}}
     * @protected
     */
    protected static _date(field: FormField, raw: unknown): {value?: unknown; error?: string;} {
        const value = typeof raw === 'string' ? Date.parse(raw) : raw;

        if (typeof value !== 'number' || !Number.isFinite(value)) {
            return {error: 'Expected a date'};
        }

        if (field.min !== undefined && value < field.min) {
            return {error: 'Date is too early'};
        }

        if (field.max !== undefined && value > field.max) {
            return {error: 'Date is too late'};
        }

        return {value: value};
    }

    /**
     * Multiselect field.
     * @param {FormField} field
     * @param {unknown} raw
     * @returns {{value?: unknown; error?: string;}}
     * @protected
     */
    protected static _multi(field: FormField, raw: unknown): {value?: unknown; error?: string;} {
        const list = Array.isArray(raw) ? raw.map((v: unknown): unknown => typeof v === 'number' ? String(v) : v) : [raw];

        if (!list.every((v: unknown): boolean => typeof v === 'string' && FormValidator._option(field, v))) {
            return {error: 'Not one of the choices'};
        }

        const value = [...new Set(list as string[])];

        if (field.min !== undefined && value.length < field.min) {
            return {error: `Choose at least ${field.min}`};
        }

        if (field.max !== undefined && value.length > field.max) {
            return {error: `Choose at most ${field.max}`};
        }

        return {value: value};
    }

    /**
     * Value is an option.
     * @param {FormField} field
     * @param {string} value
     * @returns {boolean}
     * @protected
     */
    protected static _option(field: FormField, value: string): boolean {
        return (field.options ?? []).some((o): boolean => o.value === value);
    }

}