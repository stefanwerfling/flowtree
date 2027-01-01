import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, SchemaSortConfig, SortDirection, SortKind } from '../Schemas/index.js';
import { DateValue } from './DateValue.js';
import { ListParam } from './ListParam.js';
export class SortHandler {
    static TYPE = 'Sort';
    static _COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    type = SortHandler.TYPE;
    version = 1;
    category = 'list';
    configSchema = SchemaSortConfig;
    configHints = [
        { path: 'field', label: 'List', widget: ConfigWidget.path },
        { path: 'keys', label: 'Sort by' },
        { path: 'target', label: 'Sorted list to', widget: ConfigWidget.path }
    ];
    docs = [
        'Sorts a list.',
        '',
        'Sort keys in order, each with a path in the element (empty: the element itself), ascending or descending, compared as numbers, texts or dates (auto: numbers as numbers, else texts; "a2" before "a10").',
        '',
        'Missing values come last. **Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        return ListParam.specs(input, config, `Sorted ${config.field}`);
    }
    compile(config) {
        const paths = { field: config.field, target: config.target };
        (config.keys ?? []).forEach((key, i) => {
            paths[`keys[${i}].path`] = key.path;
        });
        ListParam.check(paths);
        return config;
    }
    static compare(a, b, key) {
        const missing = (v) => v === undefined || v === null || v === '';
        if (missing(a) || missing(b)) {
            if (missing(a) === missing(b)) {
                return 0;
            }
            return missing(a) ? 1 : -1;
        }
        const sign = key.direction === SortDirection.desc ? -1 : 1;
        const kind = key.kind ?? SortKind.auto;
        const num = (v) => {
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
        const text = (v) => typeof v === 'object' ? JSON.stringify(v) : String(v);
        return sign * SortHandler._COLLATOR.compare(text(a), text(b));
    }
    run(_ctx, params, config) {
        const keys = config.keys !== undefined && config.keys.length > 0 ? config.keys : [{}];
        const value = (item, key) => key.path === undefined || key.path === '' ? item : ParamPath.get(item, key.path);
        const sorted = [...ListParam.get(params, config.field, this.type)].sort((a, b) => {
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
//# sourceMappingURL=SortHandler.js.map