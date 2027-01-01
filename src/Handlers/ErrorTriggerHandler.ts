// New: trigger entry ErrorTrigger (a failed process of another workflow starts a process)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, type ErrorTriggerConfig, ParamType, type ParamSpec, SchemaErrorTriggerConfig} from '../Schemas/index.js';
import {TriggerFilter} from './TriggerFilter.js';

/**
 * ErrorTrigger - start entry ProcessTriggers starts when a process of another workflow of the same tenant fails (like
 * the Error Trigger of n8n), e.g. to send a message. Params: `failed.process`, `failed.workflow`, `failed.version`,
 * `failed.entry`, `failed.error`. A failure of a workflow with an ErrorTrigger never starts itself.
 */
export class ErrorTriggerHandler implements EntryHandler<ErrorTriggerConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'ErrorTrigger';

    /**
     * Param root of the failure.
     */
    public static readonly FAILED = 'failed';

    public readonly type = ErrorTriggerHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'trigger';
    public readonly start = true;
    public readonly configSchema = SchemaErrorTriggerConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'workflows', label: 'Only for the workflows'},
        {path: 'filter', label: 'Filter'}
    ];
    public readonly docs = [
        'Starts a process when a process of another workflow fails, e.g. to inform someone.',
        '',
        '**Values:** `failed.process`, `failed.workflow`, `failed.version`, `failed.entry`, `failed.error`.',
        '',
        'With a *Filter* (rules like a Condition on these values, e.g. `failed.error` *contains* `timeout`) only matching',
        'failures start a process.',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    /**
     * The failure values.
     * @param {ErrorTriggerConfig} _config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(_config: ErrorTriggerConfig, input: readonly ParamSpec[]): ParamSpec[] {
        const f = ErrorTriggerHandler.FAILED;

        return ParamSpecs.set(
            input,
            {path: `${f}.process`, type: ParamType.string, label: 'Failed process'},
            {path: `${f}.workflow`, type: ParamType.string, label: 'Workflow of the failed process'},
            {path: `${f}.version`, type: ParamType.number, label: 'Workflow version'},
            {path: `${f}.entry`, type: ParamType.string, label: 'Entry that failed'},
            {path: `${f}.error`, type: ParamType.string, label: 'Error message'}
        );
    }

    /**
     * Check the filter.
     * @param {ErrorTriggerConfig} config
     * @returns {ErrorTriggerConfig}
     */
    public compile(config: ErrorTriggerConfig): ErrorTriggerConfig {
        const issues = TriggerFilter.issues(config.filter);

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

}