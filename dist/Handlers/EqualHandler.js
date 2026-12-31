import { SchemaEqualConfig, ConfigWidget } from '../Schemas/index.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class EqualHandler {
    type = 'Equal';
    version = 1;
    category = 'flow';
    configSchema = SchemaEqualConfig;
    configHints = [
        { path: 'checkField', label: 'Value', widget: ConfigWidget.path },
        { path: 'checkValue', label: 'Equals' }
    ];
    docs = [
        'Format 1 condition: compares a param with a text, case-insensitive.',
        '',
        '**Ports:** `true`, `false`. For new workflows use *Condition*.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.TRUE }, { name: Ports.FALSE }];
    }
    run(_ctx, params, config) {
        const ok = Object.hasOwn(params, config.checkField) &&
            String(params[config.checkField]).toLowerCase() === config.checkValue.toLowerCase();
        return Step.next(ok ? Ports.TRUE : Ports.FALSE, params);
    }
}
//# sourceMappingURL=EqualHandler.js.map