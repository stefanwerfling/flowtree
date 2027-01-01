import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, ParamType, SchemaWebhookConfig } from '../Schemas/index.js';
import { WebhookPath } from '../Trigger/WebhookPath.js';
export class WebhookHandler {
    static MAX_TIMEOUT = 300;
    type = 'Webhook';
    version = 1;
    category = 'trigger';
    start = true;
    configSchema = SchemaWebhookConfig;
    credentials = [
        { name: 'header', type: 'http-header', required: false },
        { name: 'basic', type: 'basic-auth', required: false }
    ];
    configHints = [
        { path: 'path', label: 'Path' },
        { path: 'method', label: 'Method' },
        { path: 'auth', label: 'Authentication' },
        { path: 'response', label: 'Answer' },
        { path: 'timeout', label: 'Wait for the answer at most', widget: ConfigWidget.seconds }
    ];
    docs = [
        'Starts a process when its URL is called. The path may hold values, e.g. `orders/:id`.',
        '',
        '**Authentication:** none, a secret header (credential *header*) or user and password (credential *basic*).',
        '',
        '**Answer:** immediately (202 with the process id), when the process ends or waits (its values as JSON), or by a',
        '*RespondWebhook* entry.',
        '',
        '**Values:** `body`, `query`, `headers`, `route` (values of the path), `method`.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        const route = WebhookPath.normalize(config.path).split('/')
            .filter((s) => WebhookPath.PARAM.test(s))
            .map((s) => ({ path: `route.${s.slice(1)}`, type: ParamType.string, label: `Path value ${s}` }));
        return ParamSpecs.set(input, { path: 'body', type: ParamType.unknown, label: 'Request body' }, { path: 'query', type: ParamType.object, label: 'Query values' }, { path: 'headers', type: ParamType.object, label: 'Request headers' }, { path: 'route', type: ParamType.object, label: 'Path values' }, ...route, { path: 'method', type: ParamType.string, label: 'HTTP method' });
    }
    compile(config) {
        const issues = [];
        const path = WebhookPath.check(config.path);
        if (path !== null) {
            issues.push(`path: ${path}`);
        }
        if (config.timeout !== undefined && (!Number.isFinite(config.timeout) || config.timeout < 1 || config.timeout > WebhookHandler.MAX_TIMEOUT)) {
            issues.push(`timeout: 1-${WebhookHandler.MAX_TIMEOUT} seconds`);
        }
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return { ...config, path: WebhookPath.normalize(config.path) };
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=WebhookHandler.js.map