import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ConfigWidget, JsonMode, ParamType, SchemaJsonConfig } from '../Schemas/index.js';
import { ListParam } from './ListParam.js';
export class JsonHandler {
    static TYPE = 'Json';
    type = JsonHandler.TYPE;
    version = 1;
    category = 'data';
    configSchema = SchemaJsonConfig;
    configHints = [
        { path: 'mode', label: 'Direction' },
        { path: 'field', label: 'Value', widget: ConfigWidget.path },
        { path: 'target', label: 'Result to', widget: ConfigWidget.path },
        { path: 'pretty', label: 'Indent' }
    ];
    docs = [
        'Turns a JSON text into data (*parse*), e.g. the text body of a webhook, or data into a JSON text (*stringify*).',
        '',
        '**Ports:** `action`, `error` (not a JSON text; `error.message`).'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }, { name: Ports.ERROR }];
    }
    params(config, input, port) {
        if (port === Ports.ERROR) {
            return ParamSpecs.set(input, { path: 'error.message', type: ParamType.string, description: 'Why the text is not JSON' });
        }
        if (config.field === undefined || config.field === '') {
            return [...input];
        }
        return ParamSpecs.set(ParamSpecs.remove(input, ListParam.target(config)), {
            path: ListParam.target(config),
            type: config.mode === JsonMode.stringify ? ParamType.string : ParamType.unknown,
            description: config.mode === JsonMode.stringify ? `${config.field} as JSON` : `Data of ${config.field}`
        });
    }
    compile(config) {
        ListParam.check({ field: config.field, target: config.target });
        return config;
    }
    run(_ctx, params, config) {
        const value = ParamPath.get(params, config.field);
        const target = ListParam.target(config);
        if (config.mode === JsonMode.stringify) {
            return Step.next(Ports.ACTION, ParamPath.set(params, target, JSON.stringify(value ?? null, null, config.pretty === true ? 2 : undefined)));
        }
        if (typeof value !== 'string') {
            return Step.next(Ports.ACTION, ParamPath.set(params, target, value ?? null));
        }
        try {
            return Step.next(Ports.ACTION, ParamPath.set(params, target, JSON.parse(value)));
        }
        catch (e) {
            return Step.next(Ports.ERROR, { ...params, error: { name: 'SyntaxError', message: e instanceof Error ? e.message : String(e) } });
        }
    }
}
//# sourceMappingURL=JsonHandler.js.map