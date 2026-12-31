import { SchemaSplitConfig, ParamType, ConfigWidget } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class SplitHandler {
    type = 'Split';
    version = 1;
    category = 'flow';
    split = true;
    configSchema = SchemaSplitConfig;
    configHints = [
        { path: 'field', label: 'List', widget: ConfigWidget.path },
        { path: 'as', label: 'Name of the element' },
        { path: 'batchSize', label: 'Elements per token' }
    ];
    docs = [
        'Runs the following entries once per element of a list: one token per element (or per batch).',
        '',
        'Each token gets the element as *Name of the element* (default `item`) and its index as `<name>Index`.',
        '',
        'Collect the results with *Aggregate* or *Join*. **Ports:** `item`, `empty` (an empty list continues once there).'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ITEM }, { name: Ports.EMPTY }];
    }
    params(config, input, port) {
        if (port !== Ports.ITEM) {
            return [...input];
        }
        const as = config.as ?? 'item';
        const batch = (config.batchSize ?? 1) > 1;
        return ParamSpecs.set(input, { path: as, type: batch ? ParamType.array : ParamType.unknown, description: batch ? `Batch of ${config.field}` : `Element of ${config.field}` }, { path: `${as}Index`, type: ParamType.number, description: 'Index of the element (batch)' });
    }
    compile(config) {
        if (config.batchSize !== undefined && (!Number.isInteger(config.batchSize) || config.batchSize < 1)) {
            throw new Error('batchSize: expected an integer >= 1');
        }
        return config;
    }
    run(_ctx, params, config) {
        const list = ParamPath.get(params, config.field);
        if (!Array.isArray(list)) {
            throw new Error(`Split: param "${config.field}" is not an array`);
        }
        if (list.length === 0) {
            return Step.next(Ports.EMPTY, params);
        }
        const as = config.as ?? 'item';
        const size = config.batchSize ?? 1;
        const index = `${as}Index`;
        const outputs = [];
        for (let i = 0; i * size < list.length; i++) {
            const item = { ...params };
            item[as] = size === 1 ? list[i] : list.slice(i * size, (i + 1) * size);
            item[index] = i;
            outputs.push({ port: Ports.ITEM, params: item });
        }
        return Step.split(...outputs);
    }
}
//# sourceMappingURL=SplitHandler.js.map