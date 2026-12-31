// New: basic entry Condition
import {type ConditionConfig, SchemaConditionConfig, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {Compare} from './Compare.js';

/**
 * Condition - tests a param (path) with an operator: port true or false.
 */
export class ConditionHandler implements EntryHandler<ConditionConfig> {

    public readonly type = 'Condition';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaConditionConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [{path: 'field', widget: ConfigWidget.path}];

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.TRUE}, {name: Ports.FALSE}];
    }

    public run(_ctx: RunContext, params: Params, config: ConditionConfig): StepResult {
        const ok = Compare.test(config.op, ParamPath.get(params, config.field), config.value, config.ignoreCase === true);

        return Step.next(ok ? Ports.TRUE : Ports.FALSE, params);
    }

}