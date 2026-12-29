import { SchemaSplitConfig } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class SplitHandler {
    type = 'Split';
    version = 1;
    category = 'flow';
    configSchema = SchemaSplitConfig;
    outputs() {
        return [{ name: Ports.ITEM }, { name: Ports.EMPTY }];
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
        const outputs = [];
        for (let i = 0; i * size < list.length; i++) {
            outputs.push({
                port: Ports.ITEM,
                params: { ...params, [as]: size === 1 ? list[i] : list.slice(i * size, (i + 1) * size), [`${as}Index`]: i }
            });
        }
        return Step.split(...outputs);
    }
}
//# sourceMappingURL=SplitHandler.js.map