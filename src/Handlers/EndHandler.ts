// New: basic entry End
import {type EndConfig, SchemaEndConfig, type ConfigFieldHint} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * End - ends the token, its params become the process result; terminate ends the whole process.
 */
export class EndHandler implements EntryHandler<EndConfig> {

    public readonly type = 'End';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaEndConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'terminate', label: 'End the whole process'},
        {path: 'outcome', label: 'Outcome'}
    ];
    public readonly docs = [
        'Ends the token. The process ends when no token is left; with *End the whole process* the other tokens are cancelled.',
        '',
        'The params of the token are the result of the process.',
        '',
        'An *Outcome* names how the process ended (e.g. `approved`): a *SubWorkflow* that runs this workflow can continue on',
        'a port of that name.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [];
    }

    public run(_ctx: RunContext, params: Params, config: EndConfig): StepResult {
        return Step.end(params, config.terminate === true, config.outcome);
    }

}