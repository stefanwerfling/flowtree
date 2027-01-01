// New: basic entry Start (process trigger)
import {FormValidator} from '../Model/FormValidator.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {SchemaStartConfig, type StartConfig, type ParamSpec, type ConfigFieldHint} from '../Schemas/index.js';

/**
 * Start - first entry of a process, passes the params on port action.
 *
 * The optional `form` describes the start form a node shows to people starting the workflow; the node validates the
 * values (FormValidator) and passes them as the start params. The handler does not check params: other triggers
 * (API, schedules, sub-workflows) pass theirs unchanged.
 */
export class StartHandler implements EntryHandler<StartConfig> {

    public readonly type = 'Start';
    public readonly version = 1;
    public readonly category = 'trigger';
    public readonly start = true;
    public readonly configSchema = SchemaStartConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'form', label: 'Start form'},
        {path: 'description', label: 'Text above the form'}
    ];
    public readonly docs = [
        'Starts a process. The values of the start form become the params of the process.',
        '',
        '**Ports:** `action` - continues with the params.',
        '',
        'A workflow may have several starts; the caller chooses one by id.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    /**
     * The start form values are passed as params.
     * @param {StartConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: StartConfig, input: readonly ParamSpec[]): ParamSpec[] {
        return ParamSpecs.set(input, ...ParamSpecs.fromForm(config.form));
    }

    /**
     * Check the start form.
     * @param {StartConfig} config
     * @returns {StartConfig}
     */
    public compile(config: StartConfig): StartConfig {
        if (config.form !== undefined) {
            const issues = FormValidator.check(config.form).map((issue: string): string => `form.${issue}`);

            if (issues.length > 0) {
                throw new Error(issues.join('; '));
            }
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

}