import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class NoOpHandler {
    type = 'NoOp';
    version = 1;
    category = 'flow';
    docs = [
        'Does nothing and passes the params on. Useful as a join point or placeholder.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=NoOpHandler.js.map