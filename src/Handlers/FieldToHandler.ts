// New: handler of the format 1 entry FieldTo (same semantics as src/Entries/FieldTo.ts)
import {type FieldToConfig, SchemaFieldToConfig, type ParamSpec, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * FieldTo - renames params (old name -> new name), port action.
 */
export class FieldToHandler implements EntryHandler<FieldToConfig> {

    public readonly type = 'FieldTo';
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaFieldToConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'fieldTo', label: 'Rename', widget: ConfigWidget.renameMap}
    ];
    public readonly docs = [
        'Format 1 entry: renames params (old name to new name).',
        '',
        '**Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    /**
     * Renamed top-level params.
     * @param {FieldToConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: FieldToConfig, input: readonly ParamSpec[]): ParamSpec[] {
        let result = [...input];

        for (const [from, to] of Object.entries(config.fieldTo ?? {})) {
            result = ParamSpecs.rename(result, from, to);
        }

        return result;
    }

    public run(_ctx: RunContext, params: Params, config: FieldToConfig): StepResult {
        const result: Record<string, unknown> = {...params};

        for (const [from, to] of Object.entries(config.fieldTo)) {
            if (Object.hasOwn(result, from)) {
                result[to] = result[from];
                delete result[from];
            }
        }

        return Step.next(Ports.ACTION, result);
    }

}