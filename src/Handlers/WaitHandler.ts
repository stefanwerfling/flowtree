// New: basic entry Wait
import {SchemaWaitConfig, type WaitConfig, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult, type WaitOptions} from '../Runtime/StepResult.js';

/**
 * Wait - stops the token (reason wait) for seconds / until a time / for an event (WorkflowRuntime.resume()),
 * then continues on port action; with event + timeout it continues on port timeout when the event did not come.
 */
export class WaitHandler implements EntryHandler<WaitConfig> {

    public readonly type = 'Wait';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaWaitConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'seconds', label: 'Wait for', widget: ConfigWidget.seconds},
        {path: 'until', label: 'Wait until', widget: ConfigWidget.timestampMs},
        {path: 'event', label: 'Event'},
        {path: 'timeout', label: 'Event timeout', widget: ConfigWidget.seconds}
    ];
    public readonly docs = [
        'Pauses the token: for a time, until a point in time or until an event resumes the process.',
        '',
        'With an event and *Event timeout* the token leaves on `timeout` when nothing arrives.',
        '',
        '**Ports:** `action`, `timeout`.'
    ].join('\n');

    public outputs(config: WaitConfig): readonly PortDefinition[] {
        return config.event !== undefined && config.timeout !== undefined ?
            [{name: Ports.ACTION}, {name: Ports.TIMEOUT}] :
            [{name: Ports.ACTION}];
    }

    public run(ctx: RunContext, _params: Params, config: WaitConfig): StepResult {
        const wait: WaitOptions = {port: Ports.ACTION};
        const now = ctx.now();

        if (config.event === undefined) {
            if (config.seconds !== undefined) {
                wait.until = now + (config.seconds * 1000);
            } else if (config.until !== undefined) {
                wait.until = config.until;
            }
        } else {
            wait.event = config.event;

            if (config.timeout !== undefined) {
                wait.until = now + (config.timeout * 1000);
                wait.timeoutPort = Ports.TIMEOUT;
            }
        }

        return Step.wait(wait);
    }

}