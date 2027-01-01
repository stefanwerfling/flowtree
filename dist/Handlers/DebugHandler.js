import { LoggerLevel } from '../Core/Logger/LoggerLevel.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { TextTemplate } from '../Runtime/TextTemplate.js';
import { ConfigWidget, DebugLevel, SchemaDebugConfig } from '../Schemas/index.js';
export class DebugHandler {
    static TYPE = 'Debug';
    static MAX_PARAMS = 2000;
    static LEVELS = {
        [DebugLevel.severe]: LoggerLevel.SEVERE,
        [DebugLevel.warning]: LoggerLevel.WARNING,
        [DebugLevel.info]: LoggerLevel.INFO,
        [DebugLevel.config]: LoggerLevel.CONFIG,
        [DebugLevel.fine]: LoggerLevel.FINE
    };
    type = DebugHandler.TYPE;
    version = 1;
    category = 'flow';
    configSchema = SchemaDebugConfig;
    configHints = [
        { path: 'message', label: 'Message', widget: ConfigWidget.templateText },
        { path: 'level', label: 'Log level' },
        { path: 'params', label: 'Append the params' }
    ];
    docs = [
        'Writes a message to the log and into the run data of the step, e.g. `Order {{params.order}} checked`.',
        '',
        'With *Append the params* the params follow as JSON (shortened). The params pass unchanged.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    static message(config, params, ctx) {
        const text = TextTemplate.render(config.message, {
            params: params,
            meta: ctx.process.meta,
            process: { id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant }
        });
        if (config.params !== true) {
            return text;
        }
        const json = JSON.stringify(params);
        return `${text} ${json.length > DebugHandler.MAX_PARAMS ? `${json.slice(0, DebugHandler.MAX_PARAMS)}…` : json}`;
    }
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    compile(config) {
        if (config.message.trim() === '' && config.params !== true) {
            throw new Error('message: enter a message or append the params');
        }
        return config;
    }
    run(ctx, params, config) {
        const message = DebugHandler.message(config, params, ctx);
        ctx.logger.log(DebugHandler.LEVELS[config.level ?? DebugLevel.info], `Debug ${ctx.process.workflow}/${ctx.entry.id} (${ctx.process.id}): ${message}`);
        return Step.next(Ports.ACTION, params, message);
    }
}
//# sourceMappingURL=DebugHandler.js.map