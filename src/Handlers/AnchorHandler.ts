// New: flow entry Anchor (E5 of docs/entries-roadmap.md; connector in of the PHP original)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type AnchorConfig, type ConfigFieldHint, SchemaAnchorConfig} from '../Schemas/index.js';

/**
 * Anchor - a named place in the workflow: Jump entries with its name continue here without an edge. Passes the
 * params on.
 */
export class AnchorHandler implements EntryHandler<AnchorConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Anchor';

    public readonly type = AnchorHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaAnchorConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'name', label: 'Name'}
    ];
    public readonly docs = [
        'A named place to continue at: every *Jump* with this name goes on here, without a drawn connection.',
        'Keeps big workflows readable (e.g. one *Anchor* `retry` and *Jumps* to it from several branches).',
        '',
        'The name is unique in the workflow. **Ports:** `action`.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public anchor(config: AnchorConfig): string | null {
        return config.name.trim() === '' ? null : config.name.trim();
    }

    public compile(config: AnchorConfig): AnchorConfig {
        if (config.name.trim() === '') {
            throw new Error('name: enter a name');
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params): StepResult {
        return Step.next(Ports.ACTION, params);
    }

}