import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class StartHandler {
    type = 'Start';
    version = 1;
    category = 'flow';
    start = true;
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=StartHandler.js.map