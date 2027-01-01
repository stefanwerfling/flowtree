// New: list entry Sort (E2 of docs/entries-roadmap.md)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {
    type ConfigFieldHint,
    ConfigWidget,
    type ParamSpec,
    SchemaSortConfig,
    type SortConfig,
    SortDirection,
    type SortKey,
    SortKind
} from '../Schemas/index.js';
import {DateValue} from './DateValue.js';
import {ListParam} from './ListParam.js';

/**
 * Sort - sorts a list by keys in order (path in the element, direction, compare as numbers / texts / dates; auto:
 * numbers and numeric texts as numbers, else texts in natural order). Missing values come last; equal elements keep
 * their order.
 */
export class SortHandler implements EntryHandler<SortConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Sort';

    /**
     * Texts in natural order ("a2" before "a10"), case ignored.
     */
    protected static readonly _COLLATOR = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});

    public readonly type = SortHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'list';
    public readonly configSchema = SchemaSortConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'List', widget: ConfigWidget.path},
        {path: 'keys', label: 'Sort by'},
        {path: 'target', label: 'Sorted list to', widget: ConfigWidget.path}
    ];
    public readonly docs = [
        'Sorts a list.',
        '',
        'Sort keys in order, each with a path in the element (empty: the element itself), ascending or descending, compared as numbers, texts or dates (auto: numbers as numbers, else texts; "a2" before "a10").',
        '',
        'Missing values come last. **Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public params(config: SortConfig, input: readonly ParamSpec[]): ParamSpec[] {
        return ListParam.specs(input, config, `Sorted ${config.field}`);
    }

    public compile(config: SortConfig): SortConfig {
        const paths: Record<string, string | undefined> = {field: config.field, target: config.target};

        (config.keys ?? []).forEach((key: SortKey, i: number): void => {
            paths[`keys[${i}].path`] = key.path;
        });

        ListParam.check(paths);

        return config;
    }

    /**
     * Compare two values of a key (missing last, whatever the direction).
     * @param {unknown} a
     * @param {unknown} b
     * @param {SortKey} key
     * @returns {number}
     */
    public static compare(a: unknown, b: unknown, key: SortKey): number {
        const missing = (v: unknown): boolean => v === undefined || v === null || v === '';

        if (missing(a) || missing(b)) {
            if (missing(a) === missing(b)) {
                return 0;
            }

            return missing(a) ? 1 : -1;
        }

        const sign = key.direction === SortDirection.desc ? -1 : 1;
        const kind = key.kind ?? SortKind.auto;
        const num = (v: unknown): number => {
            if (typeof v === 'number') {
                return v;
            }

            return typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
        };

        if (kind === SortKind.date) {
            const da = DateValue.parse(a);
            const db = DateValue.parse(b);

            if (da !== null && db !== null) {
                return sign * (da - db);
            }
        }

        if (kind === SortKind.number || kind === SortKind.auto) {
            const na = num(a);
            const nb = num(b);

            if (!Number.isNaN(na) && !Number.isNaN(nb)) {
                return sign * (na - nb);
            }
        }

        if (typeof a === 'boolean' && typeof b === 'boolean') {
            return sign * (Number(a) - Number(b));
        }

        const text = (v: unknown): string => typeof v === 'object' ? JSON.stringify(v) : String(v);

        return sign * SortHandler._COLLATOR.compare(text(a), text(b));
    }

    public run(_ctx: RunContext, params: Params, config: SortConfig): StepResult {
        const keys = config.keys !== undefined && config.keys.length > 0 ? config.keys : [{}];
        const value = (item: unknown, key: SortKey): unknown => key.path === undefined || key.path === '' ? item : ParamPath.get(item, key.path);
        const sorted = [...ListParam.get(params, config.field, this.type)].sort((a: unknown, b: unknown): number => {
            for (const key of keys) {
                const c = SortHandler.compare(value(a, key), value(b, key), key);

                if (c !== 0) {
                    return c;
                }
            }

            return 0;
        });

        return Step.next(Ports.ACTION, ListParam.put(params, config, sorted));
    }

}