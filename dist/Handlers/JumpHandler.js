import { Step } from '../Runtime/StepResult.js';
import { SchemaJumpConfig } from '../Schemas/index.js';
export class JumpHandler {
    static TYPE = 'Jump';
    type = JumpHandler.TYPE;
    version = 1;
    category = 'flow';
    configSchema = SchemaJumpConfig;
    configHints = [
        { path: 'anchor', label: 'Anchor' }
    ];
    docs = [
        'Continues at the *Anchor* with this name, without a drawn connection. The params go along unchanged.',
        '',
        'No ports.'
    ].join('\n');
    outputs() {
        return [];
    }
    jumpTo(config) {
        return config.anchor.trim() === '' ? null : config.anchor.trim();
    }
    compile(config, _entry, scope) {
        const name = config.anchor.trim();
        const target = scope.anchor(name);
        if (target === null) {
            throw new Error(name === '' ? 'anchor: enter the name of an Anchor' : `anchor: there is no Anchor "${name}"`);
        }
        return { anchor: name, target: target };
    }
    run(_ctx, params, config) {
        if (config.target === undefined) {
            throw new Error(`Jump: anchor "${config.anchor}" not resolved`);
        }
        return Step.jump(config.target, params);
    }
}
//# sourceMappingURL=JumpHandler.js.map