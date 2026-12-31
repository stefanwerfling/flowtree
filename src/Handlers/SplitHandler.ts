// New: basic entry Split
import {SchemaSplitConfig, type SplitConfig, type ParamSpec, ParamType, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {type Emit, Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Split - one token per array element (or batch) on port item, with params {...params, [as]: element,
 * [as + 'Index']: index}; an empty array continues once on port empty. A Join collects the tokens.
 */
export class SplitHandler implements EntryHandler<SplitConfig> {

    public readonly type = 'Split';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly split = true;
    public readonly configSchema = SchemaSplitConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'field', label: 'List', widget: ConfigWidget.path},
        {path: 'as', label: 'Name of the element'},
        {path: 'batchSize', label: 'Elements per token'}
    ];
    public readonly docs = [
        'Runs the following entries once per element of a list: one token per element (or per batch).',
        '',
        'Each token gets the element as *Name of the element* (default `item`) and its index as `<name>Index`.',
        '',
        'Collect the results with *Aggregate* or *Join*. **Ports:** `item`, `empty` (an empty list continues once there).'
    ].join('\n');

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ITEM}, {name: Ports.EMPTY}];
    }

    /**
     * Port item: the element under `as` and its index under `<as>Index`; port empty: unchanged.
     * @param {SplitConfig} config
     * @param {readonly ParamSpec[]} input
     * @param {string} port
     * @returns {ParamSpec[]}
     */
    public params(config: SplitConfig, input: readonly ParamSpec[], port: string): ParamSpec[] {
        if (port !== Ports.ITEM) {
            return [...input];
        }

        const as = config.as ?? 'item';
        const batch = (config.batchSize ?? 1) > 1;

        return ParamSpecs.set(input,
            {path: as, type: batch ? ParamType.array : ParamType.unknown, description: batch ? `Batch of ${config.field}` : `Element of ${config.field}`},
            {path: `${as}Index`, type: ParamType.number, description: 'Index of the element (batch)'});
    }

    public compile(config: SplitConfig): SplitConfig {
        if (config.batchSize !== undefined && (!Number.isInteger(config.batchSize) || config.batchSize < 1)) {
            throw new Error('batchSize: expected an integer >= 1');
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: SplitConfig): StepResult {
        const list = ParamPath.get(params, config.field);

        if (!Array.isArray(list)) {
            throw new Error(`Split: param "${config.field}" is not an array`);
        }

        if (list.length === 0) {
            return Step.next(Ports.EMPTY, params);
        }

        const as = config.as ?? 'item';
        const size = config.batchSize ?? 1;
        const index = `${as}Index`;
        const outputs: Emit[] = [];

        for (let i = 0; i * size < list.length; i++) {
            const item: Record<string, unknown> = {...params};

            item[as] = size === 1 ? list[i] : list.slice(i * size, (i + 1) * size);
            item[index] = i;
            outputs.push({port: Ports.ITEM, params: item});
        }

        return Step.split(...outputs);
    }

}