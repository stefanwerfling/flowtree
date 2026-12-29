import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class NoOpHandler {
    type = 'NoOp';
    version = 1;
    category = 'flow';
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=NoOpHandler.js.map