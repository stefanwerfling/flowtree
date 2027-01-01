// New: flow entry StopError (E2 of docs/entries-roadmap.md, like Stop and Error of n8n)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import type {StepResult} from '../Runtime/StepResult.js';
import {TextTemplate} from '../Runtime/TextTemplate.js';
import {type ConfigFieldHint, ConfigWidget, SchemaStopErrorConfig, type StopErrorConfig} from '../Schemas/index.js';

/**
 * StopError - fails the token with a message (placeholders); the process fails and its ErrorTriggers start, unless
 * the entry settings route errors to a port or retry.
 */
export class StopErrorHandler implements EntryHandler<StopErrorConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'StopError';

    public readonly type = StopErrorHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaStopErrorConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'message', label: 'Error message', widget: ConfigWidget.templateText}
    ];
    public readonly docs = [
        'Stops with an error, e.g. `Order {{params.order}} has no customer`.',
        '',
        'The process fails and workflows with an *ErrorTrigger* start. No ports.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [];
    }

    public compile(config: StopErrorConfig): StopErrorConfig {
        if (config.message.trim() === '') {
            throw new Error('message: enter the error message');
        }

        return config;
    }

    public run(ctx: RunContext, params: Params, config: StopErrorConfig): StepResult {
        const error = new Error(TextTemplate.render(config.message, {
            params: params,
            meta: ctx.process.meta,
            process: {id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant}
        }));

        error.name = StopErrorHandler.TYPE;

        throw error;
    }

}