import { SchemaEndConfig } from '../Schemas/index.js';
import { Step } from '../Runtime/StepResult.js';
export class EndHandler {
    type = 'End';
    version = 1;
    category = 'flow';
    configSchema = SchemaEndConfig;
    configHints = [
        { path: 'terminate', label: 'End the whole process' }
    ];
    docs = [
        'Ends the token. The process ends when no token is left; with *End the whole process* the other tokens are cancelled.',
        '',
        'The params of the token are the result of the process.'
    ].join('\n');
    outputs() {
        return [];
    }
    run(_ctx, params, config) {
        return Step.end(params, config.terminate === true);
    }
}
//# sourceMappingURL=EndHandler.js.map