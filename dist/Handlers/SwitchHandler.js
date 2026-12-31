import { SchemaSwitchConfig, ConfigWidget } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { Compare } from './Compare.js';
export class SwitchHandler {
    type = 'Switch';
    version = 1;
    category = 'flow';
    configSchema = SchemaSwitchConfig;
    configHints = [{ path: 'field', widget: ConfigWidget.path }];
    outputs(config) {
        return [...config.cases.map((c) => ({ name: c.port })), { name: Ports.DEFAULT }];
    }
    run(_ctx, params, config) {
        const value = ParamPath.get(params, config.field);
        const match = config.cases.find((c) => value !== undefined && Compare.equal(value, c.value, config.ignoreCase === true));
        return Step.next(match?.port ?? Ports.DEFAULT, params);
    }
}
//# sourceMappingURL=SwitchHandler.js.map