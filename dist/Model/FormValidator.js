import { FormFieldType } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
export class FormValidator {
    static KEY = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/u;
    static check(spec) {
        const issues = [];
        const keys = new Set();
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
                const values = (field.options ?? []).map((o) => o.value);
                if (values.length === 0) {
                    issues.push(`${at}.options: a ${field.type} field needs options`);
                }
                else if (new Set(values).size !== values.length) {
                    issues.push(`${at}.options: values must be unique`);
                }
            }
            if (field.pattern !== undefined) {
                try {
                    RegExp(field.pattern, 'u');
                }
                catch {
                    issues.push(`${at}.pattern: not a valid regular expression`);
                }
            }
            if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
                issues.push(`${at}: min is greater than max`);
            }
            if (field.visibleIf !== undefined && !spec.fields.slice(0, i).some((f) => f.key === field.visibleIf?.key)) {
                issues.push(`${at}.visibleIf.key: "${field.visibleIf.key}" is not a field before this one`);
            }
        }
        return issues;
    }
    static validate(spec, input, options = {}) {
        let values = {};
        const errors = new Map();
        const required = options.required !== false;
        for (const field of spec.fields) {
            if (field.type === FormFieldType.info) {
                continue;
            }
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
        const list = [...errors].map(([key, message]) => ({ key: key, message: message }));
        return { ok: list.length === 0, values: values, errors: list };
    }
    static coerce(field, raw) {
        if (field.type === FormFieldType.boolean) {
            if (raw === undefined || raw === null || raw === '') {
                return { value: false };
            }
            if (typeof raw === 'boolean') {
                return { value: raw };
            }
            if (raw === 'true' || raw === 'false') {
                return { value: raw === 'true' };
            }
            return { error: 'Expected yes or no' };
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
                return typeof value === 'string' && FormValidator._option(field, value) ? { value: value } : { error: 'Not one of the choices' };
            }
            case FormFieldType.multiselect:
                return FormValidator._multi(field, raw);
            default:
                return { error: `${field.type} fields are not supported` };
        }
    }
    static empty(field, value) {
        if (field.type === FormFieldType.boolean) {
            return value !== true;
        }
        return value === undefined || (Array.isArray(value) && value.length === 0);
    }
    static equal(a, b) {
        return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    }
    static _text(field, raw) {
        if (typeof raw !== 'string' && typeof raw !== 'number') {
            return { error: 'Expected a text' };
        }
        const value = String(raw);
        if (field.min !== undefined && value.length < field.min) {
            return { error: `At least ${field.min} characters` };
        }
        if (field.max !== undefined && value.length > field.max) {
            return { error: `At most ${field.max} characters` };
        }
        if (field.pattern !== undefined && !new RegExp(field.pattern, 'u').test(value)) {
            return { error: 'Invalid format' };
        }
        return { value: value };
    }
    static _number(field, raw) {
        const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw.trim()) : raw;
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            return { error: 'Expected a number' };
        }
        if (field.min !== undefined && value < field.min) {
            return { error: `At least ${field.min}` };
        }
        if (field.max !== undefined && value > field.max) {
            return { error: `At most ${field.max}` };
        }
        return { value: value };
    }
    static _date(field, raw) {
        const value = typeof raw === 'string' ? Date.parse(raw) : raw;
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            return { error: 'Expected a date' };
        }
        if (field.min !== undefined && value < field.min) {
            return { error: 'Date is too early' };
        }
        if (field.max !== undefined && value > field.max) {
            return { error: 'Date is too late' };
        }
        return { value: value };
    }
    static _multi(field, raw) {
        const list = Array.isArray(raw) ? raw.map((v) => typeof v === 'number' ? String(v) : v) : [raw];
        if (!list.every((v) => typeof v === 'string' && FormValidator._option(field, v))) {
            return { error: 'Not one of the choices' };
        }
        const value = [...new Set(list)];
        if (field.min !== undefined && value.length < field.min) {
            return { error: `Choose at least ${field.min}` };
        }
        if (field.max !== undefined && value.length > field.max) {
            return { error: `Choose at most ${field.max}` };
        }
        return { value: value };
    }
    static _option(field, value) {
        return (field.options ?? []).some((o) => o.value === value);
    }
}
//# sourceMappingURL=FormValidator.js.map