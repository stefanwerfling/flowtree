import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { SchemaAnchorConfig } from '../Schemas/index.js';
export class AnchorHandler {
    static TYPE = 'Anchor';
    type = AnchorHandler.TYPE;
    version = 1;
    category = 'flow';
    configSchema = SchemaAnchorConfig;
    configHints = [
        { path: 'name', label: 'Name' }
    ];
    docs = [
        'A named place to continue at: every *Jump* with this name goes on here, without a drawn connection.',
        'Keeps big workflows readable (e.g. one *Anchor* `retry` and *Jumps* to it from several branches).',
        '',
        'The name is unique in the workflow. **Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    anchor(config) {
        return config.name.trim() === '' ? null : config.name.trim();
    }
    compile(config) {
        if (config.name.trim() === '') {
            throw new Error('name: enter a name');
        }
        return config;
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=AnchorHandler.js.map