import { SchemaFieldToConfig, ConfigWidget } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class FieldToHandler {
    type = 'FieldTo';
    version = 1;
    category = 'data';
    configSchema = SchemaFieldToConfig;
    configHints = [
        { path: 'fieldTo', label: 'Rename', widget: ConfigWidget.renameMap }
    ];
    docs = [
        'Format 1 entry: renames params (old name to new name).',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(config, input) {
        let result = [...input];
        for (const [from, to] of Object.entries(config.fieldTo ?? {})) {
            result = ParamSpecs.rename(result, from, to);
        }
        return result;
    }
    run(_ctx, params, config) {
        const result = { ...params };
        for (const [from, to] of Object.entries(config.fieldTo)) {
            if (Object.hasOwn(result, from)) {
                result[to] = result[from];
                delete result[from];
            }
        }
        return Step.next(Ports.ACTION, result);
    }
}
//# sourceMappingURL=FieldToHandler.js.map