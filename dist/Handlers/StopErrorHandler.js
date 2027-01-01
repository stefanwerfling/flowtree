import { TextTemplate } from '../Runtime/TextTemplate.js';
import { ConfigWidget, SchemaStopErrorConfig } from '../Schemas/index.js';
export class StopErrorHandler {
    static TYPE = 'StopError';
    type = StopErrorHandler.TYPE;
    version = 1;
    category = 'flow';
    configSchema = SchemaStopErrorConfig;
    configHints = [
        { path: 'message', label: 'Error message', widget: ConfigWidget.templateText }
    ];
    docs = [
        'Stops with an error, e.g. `Order {{params.order}} has no customer`.',
        '',
        'The process fails and workflows with an *ErrorTrigger* start. No ports.'
    ].join('\n');
    outputs() {
        return [];
    }
    compile(config) {
        if (config.message.trim() === '') {
            throw new Error('message: enter the error message');
        }
        return config;
    }
    run(ctx, params, config) {
        const error = new Error(TextTemplate.render(config.message, {
            params: params,
            meta: ctx.process.meta,
            process: { id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant }
        }));
        error.name = StopErrorHandler.TYPE;
        throw error;
    }
}
//# sourceMappingURL=StopErrorHandler.js.map