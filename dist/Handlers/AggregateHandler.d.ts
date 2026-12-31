import { type AggregateConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, JoinDecision, JoinView, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class AggregateHandler implements EntryHandler<AggregateConfig> {
    readonly type = "Aggregate";
    readonly version = 1;
    readonly category = "data";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: AggregateConfig, input: readonly ParamSpec[]): ParamSpec[];
    run(_ctx: RunContext, params: Params, config: AggregateConfig): StepResult;
    join(view: JoinView, config: AggregateConfig): JoinDecision;
}
