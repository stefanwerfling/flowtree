// New: flow entry Jump (E5 of docs/entries-roadmap.md; connector out of the PHP original)
import type {CompileScope, EntryHandler, EntryInfo, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, type JumpConfig, SchemaJumpConfig} from '../Schemas/index.js';

/**
 * Config of Jump after compile(): the entry id of the Anchor.
 */
export type JumpCompiled = JumpConfig & {target?: string;};

/**
 * Jump - continues at the Anchor of the same name (Step.jump), without an edge. The compiler resolves the name, a
 * missing Anchor is a compile error.
 */
export class JumpHandler implements EntryHandler<JumpCompiled> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Jump';

    public readonly type = JumpHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaJumpConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'anchor', label: 'Anchor'}
    ];
    public readonly docs = [
        'Continues at the *Anchor* with this name, without a drawn connection. The params go along unchanged.',
        '',
        'No ports.'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [];
    }

    public jumpTo(config: JumpCompiled): string | null {
        return config.anchor.trim() === '' ? null : config.anchor.trim();
    }

    public compile(config: JumpCompiled, _entry: EntryInfo, scope: CompileScope): JumpCompiled {
        const name = config.anchor.trim();
        const target = scope.anchor(name);

        if (target === null) {
            throw new Error(name === '' ? 'anchor: enter the name of an Anchor' : `anchor: there is no Anchor "${name}"`);
        }

        return {anchor: name, target: target};
    }

    public run(_ctx: RunContext, params: Params, config: JumpCompiled): StepResult {
        if (config.target === undefined) {
            throw new Error(`Jump: anchor "${config.anchor}" not resolved`);
        }

        return Step.jump(config.target, params);
    }

}