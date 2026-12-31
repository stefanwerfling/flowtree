// New: basic entry Switch
import {SchemaSwitchConfig, type SwitchCase, type SwitchConfig, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {Compare} from './Compare.js';

/**
 * Switch - one output port per case (first match wins), else port default.
 */
export class SwitchHandler implements EntryHandler<SwitchConfig> {

    public readonly type = 'Switch';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaSwitchConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [{path: 'field', widget: ConfigWidget.path}];

    public outputs(config: SwitchConfig): readonly PortDefinition[] {
        return [...config.cases.map((c: SwitchCase): PortDefinition => ({name: c.port})), {name: Ports.DEFAULT}];
    }

    public run(_ctx: RunContext, params: Params, config: SwitchConfig): StepResult {
        const value = ParamPath.get(params, config.field);
        const match = config.cases.find((c: SwitchCase): boolean => value !== undefined && Compare.equal(value, c.value, config.ignoreCase === true));

        return Step.next(match?.port ?? Ports.DEFAULT, params);
    }

}