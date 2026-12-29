import { SchemaEndConfig } from '../Schemas/index.js';
import { Step } from '../Runtime/StepResult.js';
export class EndHandler {
    type = 'End';
    version = 1;
    category = 'flow';
    configSchema = SchemaEndConfig;
    outputs() {
        return [];
    }
    run(_ctx, params, config) {
        return Step.end(params, config.terminate === true);
    }
}
//# sourceMappingURL=EndHandler.js.map