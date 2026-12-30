// New: basic entry Split
import {SchemaSplitConfig, type SplitConfig} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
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
    public readonly configSchema = SchemaSplitConfig;

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ITEM}, {name: Ports.EMPTY}];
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