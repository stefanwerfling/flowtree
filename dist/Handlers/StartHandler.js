import { FormValidator } from '../Model/FormValidator.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { SchemaStartConfig } from '../Schemas/index.js';
export class StartHandler {
    type = 'Start';
    version = 1;
    category = 'trigger';
    start = true;
    configSchema = SchemaStartConfig;
    configHints = [
        { path: 'form', label: 'Start form' },
        { path: 'description', label: 'Text above the form' }
    ];
    docs = [
        'Starts a process. The values of the start form become the params of the process.',
        '',
        '**Ports:** `action` - continues with the params.',
        '',
        'A workflow may have several starts; the caller chooses one by id.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        return ParamSpecs.set(input, ...ParamSpecs.fromForm(config.form));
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