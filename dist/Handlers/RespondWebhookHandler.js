import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { TextTemplate } from '../Runtime/TextTemplate.js';
import { ConfigWidget, SchemaRespondWebhookConfig } from '../Schemas/index.js';
export class RespondWebhookHandler {
    static GLOBAL = 'webhook.response';
    type = 'RespondWebhook';
    version = 1;
    category = 'integration';
    configSchema = SchemaRespondWebhookConfig;
    configHints = [
        { path: 'status', label: 'HTTP status' },
        { path: 'headers', label: 'Headers', widget: ConfigWidget.textMap },
        { path: 'bodyFrom', label: 'Body from', widget: ConfigWidget.path },
        { path: 'text', label: 'Text body', widget: ConfigWidget.templateText }
    ];
    docs = [
        'Answers the call of the Webhook that started the process (Webhook answer "by RespondWebhook") and goes on.',
        '',
        'The body is a text with placeholders, the value of *Body from*, or all values of the process as JSON.',
        'Only the first answer is sent.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    compile(config) {
        const issues = [];
        if (config.status !== undefined && (!Number.isInteger(config.status) || config.status < 100 || config.status > 599)) {
            issues.push('status: 100-599');
        }
        if (config.bodyFrom !== undefined && config.text !== undefined) {
            issues.push('text: either a text body or "Body from"');
        }
        if (config.bodyFrom !== undefined) {
            try {
                ParamPath.parse(config.bodyFrom);
            }
            catch (e) {
                issues.push(`bodyFrom: ${e instanceof Error ? e.message : String(e)}`);
            }
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    static response(config, scope) {
        const headers = {};
        for (const [name, value] of Object.entries(config.headers ?? {})) {
            headers[name] = TextTemplate.render(value, scope);
        }
        let body;
        if (config.text !== undefined) {
            body = TextTemplate.render(config.text, scope);
        }
        else if (config.bodyFrom === undefined) {
            body = scope.params;
        }
        else {
            body = ParamPath.get(scope.params, config.bodyFrom) ?? null;
        }
        return { status: config.status ?? 200, headers: headers, body: body };
    }
    run(ctx, params, config) {
        if (!ctx.global.has(RespondWebhookHandler.GLOBAL)) {
            ctx.global.set(RespondWebhookHandler.GLOBAL, RespondWebhookHandler.response(config, {
                params: params,
                meta: ctx.process.meta,
                process: { id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant }
            }));
        }
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=RespondWebhookHandler.js.map