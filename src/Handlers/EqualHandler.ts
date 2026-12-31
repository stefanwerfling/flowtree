// New: handler of the format 1 entry Equal (same semantics as src/Entries/Equal.ts)
import {type EqualConfig, SchemaEqualConfig, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Equal - port true if params[checkField] equals checkValue (as strings, case-insensitive), else false.
 */
export class EqualHandler implements EntryHandler<EqualConfig> {

    public readonly type = 'Equal';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaEqualConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'checkField', label: 'Value', widget: ConfigWidget.path},
        {path: 'checkValue', label: 'Equals'}
    ];
    public readonly docs = [
        'Format 1 condition: compares a param with a text, case-insensitive.',
        '',
        '**Ports:** `true`, `false`. For new workflows use *Condition*.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.TRUE}, {name: Ports.FALSE}];
    }

    public run(_ctx: RunContext, params: Params, config: EqualConfig): StepResult {
        const ok = Object.hasOwn(params, config.checkField) &&
            String(params[config.checkField]).toLowerCase() === config.checkValue.toLowerCase();

        return Step.next(ok ? Ports.TRUE : Ports.FALSE, params);
    }

}