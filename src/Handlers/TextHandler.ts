// New: text entry Text (E2 of docs/entries-roadmap.md; text part / text like of format 1)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type TemplateScope, TextTemplate} from '../Runtime/TextTemplate.js';
import {type ConfigFieldHint, ConfigWidget, type ParamSpec, ParamType, SchemaTextConfig, type TextConfig, TextOperation} from '../Schemas/index.js';
import {ListParam} from './ListParam.js';

/**
 * Text - one operation on a text param: part between two texts, replace (text or regular expression), upper / lower
 * case, capitalize, trim, match (yes / no), extract (first match or group 1, or all), split into a list, join a
 * list, length. Texts of the config may hold placeholders.
 */
export class TextHandler implements EntryHandler<TextConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Text';

    /**
     * Max. length of a regular expression.
     */
    public static readonly MAX_REGEX = 500;

    public readonly type = TextHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'text';
    public readonly configSchema = SchemaTextConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'operation', label: 'Operation'},
        {path: 'field', label: 'Text', widget: ConfigWidget.path},
        {path: 'target', label: 'Result to', widget: ConfigWidget.path},
        {path: 'start', label: 'After', widget: ConfigWidget.template},
        {path: 'end', label: 'Before', widget: ConfigWidget.template},
        {path: 'search', label: 'Search', widget: ConfigWidget.template},
        {path: 'replacement', label: 'Replace with', widget: ConfigWidget.template},
        {path: 'regex', label: 'Regular expression'},
        {path: 'ignoreCase', label: 'Ignore case'},
        {path: 'all', label: 'Every occurrence'},
        {path: 'separator', label: 'Separator'}
    ];
    public readonly docs = [
        'Works on a text:',
        '',
        '- *between*: the part after *After* and before *Before* (e.g. the order number in a mail subject)',
        '- *replace*: text or regular expression (`$1` for a group), first or every occurrence',
        '- *upper* / *lower* / *capitalize* / *trim*',
        '- *match*: yes / no; *extract*: the match (group 1 if any), or a list of all',
        '- *split* into a list / *join* a list with the separator; *length*',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: TextConfig, input: readonly ParamSpec[]): ParamSpec[] {
        if (config.field === undefined || config.field === '') {
            return [...input];
        }

        const target = ListParam.target(config);
        const types: Partial<Record<TextOperation, ParamType>> = {
            [TextOperation.match]: ParamType.boolean,
            [TextOperation.length]: ParamType.number,
            [TextOperation.split]: ParamType.array,
            [TextOperation.extract]: config.all === true ? ParamType.array : ParamType.string
        };

        return ParamSpecs.set(ParamSpecs.remove(input, target), {path: target, type: types[config.operation] ?? ParamType.string, description: `${config.operation} of ${config.field}`});
    }

    public compile(config: TextConfig): TextConfig {
        const issues: string[] = [];
        const needs = (key: keyof TextConfig, ...ops: TextOperation[]): void => {
            const value = config[key];

            if (ops.includes(config.operation) && (typeof value !== 'string' || value === '')) {
                issues.push(`${key}: required for ${config.operation}`);
            }
        };

        needs('search', TextOperation.replace, TextOperation.match, TextOperation.extract);

        if (config.operation === TextOperation.between && (config.start ?? '') === '' && (config.end ?? '') === '') {
            issues.push('start or end: required for between');
        }

        if (config.regex === true && config.search !== undefined && !TextTemplate.has(config.search)) {
            try {
                TextHandler.regex(config.search, config, false);
            } catch (e) {
                issues.push(`search: ${e instanceof Error ? e.message : String(e)}`);
            }
        }

        ListParam.check({field: config.field, target: config.target}, issues);

        return config;
    }

    /**
     * Regular expression of the config.
     * @param {string} source
     * @param {TextConfig} config
     * @param {boolean} global
     * @returns {RegExp}
     */
    public static regex(source: string, config: TextConfig, global: boolean): RegExp {
        if (source.length > TextHandler.MAX_REGEX) {
            throw new Error(`regular expression longer than ${TextHandler.MAX_REGEX} characters`);
        }

        return new RegExp(source, `u${config.ignoreCase === true ? 'i' : ''}${global ? 'g' : ''}`);
    }

    /**
     * Search pattern: the regex or the escaped text.
     * @param {string} search
     * @param {TextConfig} config
     * @param {boolean} global
     * @returns {RegExp}
     */
    public static pattern(search: string, config: TextConfig, global: boolean): RegExp {
        return config.regex === true ? TextHandler.regex(search, config, global) :
            new RegExp(search.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'), `u${config.ignoreCase === true ? 'i' : ''}${global ? 'g' : ''}`);
    }

    /**
     * Apply the operation.
     * @param {unknown} value
     * @param {TextConfig} config texts already rendered
     * @returns {unknown}
     */
    public static apply(value: unknown, config: TextConfig): unknown {
        const separator = config.separator ?? ',';

        if (config.operation === TextOperation.join) {
            return Array.isArray(value) ? value.map((v: unknown): string => TextTemplate.text(v)).join(separator) : TextTemplate.text(value);
        }

        const text = TextTemplate.text(value);

        switch (config.operation) {
            case TextOperation.between: {
                const lower = config.ignoreCase === true ? text.toLowerCase() : text;
                const start = config.start ?? '';
                const end = config.end ?? '';
                const from = start === '' ? 0 : lower.indexOf(config.ignoreCase === true ? start.toLowerCase() : start);

                if (from === -1) {
                    return '';
                }

                const begin = from + start.length;
                const to = end === '' ? text.length : lower.indexOf(config.ignoreCase === true ? end.toLowerCase() : end, begin);

                return to === -1 ? '' : text.slice(begin, to);
            }

            case TextOperation.replace: {
                const replacement = config.replacement ?? '';

                const pattern = TextHandler.pattern(config.search ?? '', config, config.all === true);

                // a literal replacement: "$" has no meaning
                return config.regex === true ? text.replace(pattern, replacement) : text.replace(pattern, (): string => replacement);
            }

            case TextOperation.upper:
                return text.toUpperCase();

            case TextOperation.lower:
                return text.toLowerCase();

            case TextOperation.capitalize:
                return text.replace(/(^|[\s\-/])(\p{L})/gu, (_m: string, before: string, letter: string): string => `${before}${letter.toUpperCase()}`);

            case TextOperation.trim:
                return text.trim();

            case TextOperation.match:
                return TextHandler.pattern(config.search ?? '', config, false).test(text);

            case TextOperation.extract: {
                const pattern = TextHandler.pattern(config.search ?? '', config, true);
                const found = [...text.matchAll(pattern)].map((m: RegExpExecArray): string => m[1] ?? m[0]);

                return config.all === true ? found : found[0] ?? null;
            }

            case TextOperation.split:
                return text === '' ? [] : text.split(separator);

            default:
                return [...text].length;
        }
    }

    public run(ctx: RunContext, params: Params, config: TextConfig): StepResult {
        const scope: TemplateScope = {
            params: params,
            meta: ctx.process.meta,
            process: {id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant}
        };
        const render = (text: string | undefined): string | undefined => text === undefined ? undefined : TextTemplate.render(text, scope);
        const rendered: TextConfig = {
            ...config,
            start: render(config.start),
            end: render(config.end),
            search: render(config.search),
            replacement: render(config.replacement)
        };

        return Step.next(Ports.ACTION, ParamPath.set(params, ListParam.target(config), TextHandler.apply(ParamPath.get(params, config.field), rendered)));
    }

}