import { ParamPath } from './ParamPath.js';
export class TextTemplate {
    static PATTERN = /\{\{\s*([A-Za-z_$][\w$]*(?:(?:\.[\w$]+)|(?:\[\d+\]))*)\s*\}\}/gu;
    static SINGLE = /^\{\{\s*([A-Za-z_$][\w$]*(?:(?:\.[\w$]+)|(?:\[\d+\]))*)\s*\}\}$/u;
    static ROOTS = ['params', 'meta', 'process'];
    static has(template) {
        return new RegExp(TextTemplate.PATTERN.source, 'u').test(template);
    }
    static lookup(path, scope) {
        const dot = path.search(/[.[]/u);
        const root = dot === -1 ? path : path.slice(0, dot);
        if (!TextTemplate.ROOTS.includes(root)) {
            return undefined;
        }
        const data = { params: scope.params, meta: scope.meta ?? {}, process: scope.process ?? {} };
        try {
            return ParamPath.get(data, path);
        }
        catch {
            return undefined;
        }
    }
    static text(value) {
        if (value === null || value === undefined) {
            return '';
        }
        if (typeof value === 'string') {
            return value;
        }
        if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
            return String(value);
        }
        try {
            return JSON.stringify(value);
        }
        catch {
            return '';
        }
    }
    static render(template, scope) {
        return template.replace(new RegExp(TextTemplate.PATTERN.source, 'gu'), (_match, path) => TextTemplate.text(TextTemplate.lookup(path, scope)));
    }
    static value(value, scope) {
        if (typeof value === 'string') {
            const single = TextTemplate.SINGLE.exec(value);
            if (single !== null) {
                return TextTemplate.lookup(single[1], scope) ?? null;
            }
            return TextTemplate.render(value, scope);
        }
        if (Array.isArray(value)) {
            return value.map((item) => TextTemplate.value(item, scope));
        }
        if (value !== null && typeof value === 'object') {
            const result = {};
            for (const [key, item] of Object.entries(value)) {
                result[key] = TextTemplate.value(item, scope);
            }
            return result;
        }
        return value;
    }
}
//# sourceMappingURL=TextTemplate.js.map