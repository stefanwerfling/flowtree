import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type CounterConfig, type ParamSpec } from '../Schemas/index.js';
export declare class CounterHandler implements EntryHandler<CounterConfig> {
    static readonly TYPE = "Counter";
    static readonly GLOBAL = "counter.";
    readonly type = "Counter";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        step: import("vts").OptionalSchema<import("vts").NumberSchema>;
        start: import("vts").OptionalSchema<import("vts").NumberSchema>;
        reset: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: CounterConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: CounterConfig): CounterConfig;
    run(ctx: RunContext, params: Params, config: CounterConfig): StepResult;
}
