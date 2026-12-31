import { FormValidator } from '../Model/FormValidator.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { SchemaStartConfig } from '../Schemas/index.js';
export class StartHandler {
    type = 'Start';
    version = 1;
    category = 'flow';
    start = true;
    configSchema = SchemaStartConfig;
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    compile(config) {
        if (config.form !== undefined) {
            const issues = FormValidator.check(config.form).map((issue) => `form.${issue}`);
            if (issues.length > 0) {
                throw new Error(issues.join('; '));
            }
        }
        return config;
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=StartHandler.js.map