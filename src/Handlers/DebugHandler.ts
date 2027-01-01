// New: flow entry Debug (E6 of docs/entries-roadmap.md; the debug entry of the PHP original)
import {LoggerLevel} from '../Core/Logger/LoggerLevel.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {TextTemplate} from '../Runtime/TextTemplate.js';
import {type ConfigFieldHint, ConfigWidget, type DebugConfig, DebugLevel, SchemaDebugConfig} from '../Schemas/index.js';

/**
 * Debug - writes a message (placeholders) to the log of the runtime and into the run trace of the step, optionally
 * with the params as JSON; the params pass unchanged.
 */
export class DebugHandler implements EntryHandler<DebugConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Debug';

    /**
     * Characters of the params JSON in the message at most.
     */
    public static readonly MAX_PARAMS = 2000;

    /**
     * Logger level of a DebugLevel.
     */
    public static readonly LEVELS: Readonly<Record<DebugLevel, number>> = {
        [DebugLevel.severe]: LoggerLevel.SEVERE,
        [DebugLevel.warning]: LoggerLevel.WARNING,
        [DebugLevel.info]: LoggerLevel.INFO,
        [DebugLevel.config]: LoggerLevel.CONFIG,
        [DebugLevel.fine]: LoggerLevel.FINE
    };

    public readonly type = DebugHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaDebugConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'message', label: 'Message', widget: ConfigWidget.templateText},
        {path: 'level', label: 'Log level'},
        {path: 'params', label: 'Append the params'}
    ];
    public readonly docs = [
        'Writes a message to the log and into the run data of the step, e.g. `Order {{params.order}} checked`.',
        '',
        'With *Append the params* the params follow as JSON (shortened). The params pass unchanged.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    /**
     * The message of a run.
     * @param {DebugConfig} config
     * @param {Params} params
     * @param {RunContext} ctx
     * @returns {string}
     */
    public static message(config: DebugConfig, params: Params, ctx: RunContext): string {
        const text = TextTemplate.render(config.message, {
            params: params,
            meta: ctx.process.meta,
            process: {id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant}
        });

        if (config.params !== true) {
            return text;
        }

        const json = JSON.stringify(params);

        return `${text} ${json.length > DebugHandler.MAX_PARAMS ? `${json.slice(0, DebugHandler.MAX_PARAMS)}…` : json}`;
    }

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public compile(config: DebugConfig): DebugConfig {
        if (config.message.trim() === '' && config.params !== true) {
            throw new Error('message: enter a message or append the params');
        }

        return config;
    }

    public run(ctx: RunContext, params: Params, config: DebugConfig): StepResult {
        const message = DebugHandler.message(config, params, ctx);

        ctx.logger.log(DebugHandler.LEVELS[config.level ?? DebugLevel.info], `Debug ${ctx.process.workflow}/${ctx.entry.id} (${ctx.process.id}): ${message}`);

        return Step.next(Ports.ACTION, params, message);
    }

}