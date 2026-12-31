import { SchemaConditionConfig, ConfigWidget } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { Compare } from './Compare.js';
export class ConditionHandler {
    type = 'Condition';
    version = 1;
    category = 'flow';
    configSchema = SchemaConditionConfig;
    configHints = [{ path: 'field', widget: ConfigWidget.path }];
    outputs() {
        return [{ name: Ports.TRUE }, { name: Ports.FALSE }];
    }
    run(_ctx, params, config) {
        const ok = Compare.test(config.op, ParamPath.get(params, config.field), config.value, config.ignoreCase === true);
        return Step.next(ok ? Ports.TRUE : Ports.FALSE, params);
    }
}
//# sourceMappingURL=ConditionHandler.js.map