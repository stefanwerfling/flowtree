import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, SchemaUniqueConfig } from '../Schemas/index.js';
import { ListParam } from './ListParam.js';
export class UniqueHandler {
    static TYPE = 'Unique';
    type = UniqueHandler.TYPE;
    version = 1;
    category = 'list';
    configSchema = SchemaUniqueConfig;
    configHints = [
        { path: 'field', label: 'List', widget: ConfigWidget.path },
        { path: 'paths', label: 'Same when equal' },
        { path: 'keepLast', label: 'Keep the last one' },
        { path: 'target', label: 'Result to', widget: ConfigWidget.path }
    ];
    docs = [
        'Removes duplicates from a list.',
        '',
        'Two elements are the same when the values at the paths are equal (e.g. `email`); without paths the whole elements are compared.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        return ListParam.specs(input, config, `${config.field} without duplicates`);
    }
    compile(config) {
        const paths = { field: config.field, target: config.target };
        (config.paths ?? []).forEach((path, i) => {
            paths[`paths[${i}]`] = path;
        });
        ListParam.check(paths);
        return config;
    }
    run(_ctx, params, config) {
        const paths = (config.paths ?? []).filter((p) => p !== '');
        const keyOf = (item) => ListParam.key(paths.length === 0 ? item : paths.map((p) => ParamPath.get(item, p)));
        const list = ListParam.get(params, config.field, this.type);
        const seen = new Map();
        list.forEach((item, index) => {
            const key = keyOf(item);
            if (!seen.has(key) || config.keepLast === true) {
                seen.set(key, index);
            }
        });
        const keep = new Set(seen.values());
        return Step.next(Ports.ACTION, ListParam.put(params, config, list.filter((_item, index) => keep.has(index))));
    }
}
//# sourceMappingURL=UniqueHandler.js.map