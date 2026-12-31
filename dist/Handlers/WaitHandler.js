import { SchemaWaitConfig, ConfigWidget } from '../Schemas/index.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class WaitHandler {
    type = 'Wait';
    version = 1;
    category = 'flow';
    configSchema = SchemaWaitConfig;
    configHints = [
        { path: 'seconds', label: 'Wait for', widget: ConfigWidget.seconds },
        { path: 'until', label: 'Wait until', widget: ConfigWidget.timestampMs },
        { path: 'event', label: 'Event' },
        { path: 'timeout', label: 'Event timeout', widget: ConfigWidget.seconds }
    ];
    docs = [
        'Pauses the token: for a time, until a point in time or until an event resumes the process.',
        '',
        'With an event and *Event timeout* the token leaves on `timeout` when nothing arrives.',
        '',
        '**Ports:** `action`, `timeout`.'
    ].join('\n');
    outputs(config) {
        return config.event !== undefined && config.timeout !== undefined ?
            [{ name: Ports.ACTION }, { name: Ports.TIMEOUT }] :
            [{ name: Ports.ACTION }];
    }
    run(ctx, _params, config) {
        const wait = { port: Ports.ACTION };
        const now = ctx.now();
        if (config.event === undefined) {
            if (config.seconds !== undefined) {
                wait.until = now + (config.seconds * 1000);
            }
            else if (config.until !== undefined) {
                wait.until = config.until;
            }
        }
        else {
            wait.event = config.event;
            if (config.timeout !== undefined) {
                wait.until = now + (config.timeout * 1000);
                wait.timeoutPort = Ports.TIMEOUT;
            }
        }
        return Step.wait(wait);
    }
}
//# sourceMappingURL=WaitHandler.js.map