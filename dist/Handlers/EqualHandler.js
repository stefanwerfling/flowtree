import { SchemaEqualConfig } from '../Schemas/index.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class EqualHandler {
    type = 'Equal';
    version = 1;
    category = 'flow';
    configSchema = SchemaEqualConfig;
    outputs() {
        return [{ name: Ports.TRUE }, { name: Ports.FALSE }];
    }
    run(_ctx, params, config) {
        const ok = Object.hasOwn(params, config.checkField) &&
            String(params[config.checkField]).toLowerCase() === config.checkValue.toLowerCase();
        return Step.next(ok ? Ports.TRUE : Ports.FALSE, params);
    }
}
//# sourceMappingURL=EqualHandler.js.map