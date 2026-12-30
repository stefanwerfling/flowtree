// New: text templates for user tasks ({{params.a.b}}), paths only, no code evaluation
import {ParamPath} from './ParamPath.js';

/**
 * Data a template reads: `params.*`, `meta.*` (process meta), `process.*` (id, workflow, version, tenant).
 */
export type TemplateScope = {
    readonly params: Readonly<Record<string, unknown>>;
    readonly meta?: Readonly<Record<string, unknown>>;
    readonly process?: Readonly<Record<string, unknown>>;
};

/**
 * TextTemplate - `{{ path }}` placeholders resolved with ParamPath against a TemplateScope:
 * - the path starts with `params`, `meta` or `process` (other roots render empty)
 * - strings render as is, numbers / booleans with String(), objects / arrays as JSON, null / missing as ''
 * - no expressions, filters or loops: the rendered text is data, the UI escapes it
 */
export class TextTemplate {

    /**
     * Placeholder pattern.
     */
    public static readonly PATTERN = /\{\{\s*([A-Za-z_$][\w$]*(?:(?:\.[\w$]+)|(?:\[\d+\]))*)\s*\}\}/gu;

    /**
     * Whole-string placeholder (raw value).
     */
    public static readonly SINGLE = /^\{\{\s*([A-Za-z_$][\w$]*(?:(?:\.[\w$]+)|(?:\[\d+\]))*)\s*\}\}$/u;

    /**
     * Roots a path may start with.
     */
    public static readonly ROOTS: readonly string[] = ['params', 'meta', 'process'];

    /**
     * Text contains a placeholder.
     * @param {string} template
     * @returns {boolean}
     */
    public static has(template: string): boolean {
        return new RegExp(TextTemplate.PATTERN.source, 'u').test(template);
    }

    /**
     * Value of a path.
     * @param {string} path
     * @param {TemplateScope} scope
     * @returns {unknown}
     */
    public static lookup(path: string, scope: TemplateScope): unknown {
        const dot = path.search(/[.[]/u);
        const root = dot === -1 ? path : path.slice(0, dot);

        if (!TextTemplate.ROOTS.includes(root)) {
            return undefined;
        }

        const data = {params: scope.params, meta: scope.meta ?? {}, process: scope.process ?? {}};

        try {
            return ParamPath.get(data, path);
        } catch {
            // forbidden keys (__proto__, prototype, constructor)
            return undefined;
        }
    }

    /**
     * Text of a value.
     * @param {unknown} value
     * @returns {string}
     */
    public static text(value: unknown): string {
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
        } catch {
            return '';
        }
    }

    /**
     * Render a template to text.
     * @param {string} template
     * @param {TemplateScope} scope
     * @returns {string}
     */
    public static render(template: string, scope: TemplateScope): string {
        return template.replace(new RegExp(TextTemplate.PATTERN.source, 'gu'), (_match: string, path: string): string => TextTemplate.text(TextTemplate.lookup(path, scope)));
    }

    /**
     * Render a value: a string that is exactly one placeholder gives the raw value (e.g. a number for a default),
     * other strings are rendered, arrays / objects are rendered deep, other values are returned as is.
     * @param {unknown} value
     * @param {TemplateScope} scope
     * @returns {unknown}
     */
    public static value(value: unknown, scope: TemplateScope): unknown {
        if (typeof value === 'string') {
            const single = TextTemplate.SINGLE.exec(value);

            if (single !== null) {
                return TextTemplate.lookup(single[1], scope) ?? null;
            }

            return TextTemplate.render(value, scope);
        }

        if (Array.isArray(value)) {
            return value.map((item: unknown): unknown => TextTemplate.value(item, scope));
        }

        if (value !== null && typeof value === 'object') {
            const result: Record<string, unknown> = {};

            for (const [key, item] of Object.entries(value)) {
                result[key] = TextTemplate.value(item, scope);
            }

            return result;
        }

        return value;
    }

}