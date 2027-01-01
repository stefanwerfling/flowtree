// New: data entry Json (E2 of docs/entries-roadmap.md; the json entries of format 1)
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type ConfigFieldHint, ConfigWidget, type JsonConfig, JsonMode, type ParamSpec, ParamType, SchemaJsonConfig} from '../Schemas/index.js';
import {ListParam} from './ListParam.js';

/**
 * Json - JSON text to data (parse) or data to JSON text (stringify). Port error with `error.message` for a text
 * that is no JSON.
 */
export class JsonHandler implements EntryHandler<JsonConfig> {

    /**
     * Entry type.
     */
    public static readonly TYPE = 'Json';

    public readonly type = JsonHandler.TYPE;
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaJsonConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'mode', label: 'Direction'},
        {path: 'field', label: 'Value', widget: ConfigWidget.path},
        {path: 'target', label: 'Result to', widget: ConfigWidget.path},
        {path: 'pretty', label: 'Indent'}
    ];
    public readonly docs = [
        'Turns a JSON text into data (*parse*), e.g. the text body of a webhook, or data into a JSON text (*stringify*).',
        '',
        '**Ports:** `action`, `error` (not a JSON text; `error.message`).'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}, {name: Ports.ERROR}];
    }

    public params(config: JsonConfig, input: readonly ParamSpec[], port: string): ParamSpec[] {
        if (port === Ports.ERROR) {
            return ParamSpecs.set(input, {path: 'error.message', type: ParamType.string, description: 'Why the text is not JSON'});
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

    public compile(config: JsonConfig): JsonConfig {
        ListParam.check({field: config.field, target: config.target});

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: JsonConfig): StepResult {
        const value = ParamPath.get(params, config.field);
        const target = ListParam.target(config);

        if (config.mode === JsonMode.stringify) {
            return Step.next(Ports.ACTION, ParamPath.set(params, target, JSON.stringify(value ?? null, null, config.pretty === true ? 2 : undefined)));
        }

        if (typeof value !== 'string') {
            // already data (e.g. a JSON body parsed by the server)
            return Step.next(Ports.ACTION, ParamPath.set(params, target, value ?? null));
        }

        try {
            return Step.next(Ports.ACTION, ParamPath.set(params, target, JSON.parse(value) as unknown));
        } catch (e) {
            return Step.next(Ports.ERROR, {...params, error: {name: 'SyntaxError', message: e instanceof Error ? e.message : String(e)}});
        }
    }

}