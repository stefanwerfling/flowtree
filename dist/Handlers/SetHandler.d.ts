import { type SetConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
type SetPlan = {
    copy: [string, readonly string[], string][];
    values: [string, readonly string[], unknown][];
};
export declare class SetHandler implements EntryHandler<SetConfig> {
    readonly type = "Set";
    readonly version = 1;
    readonly category = "data";
    readonly configSchema: import("vts").ObjectSchema<{
        values: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
        copy: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        remove: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        keepOnly: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: SetConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: SetConfig): SetConfig;
    protected static readonly _plans: WeakMap<SetConfig, SetPlan>;
    protected static _plan(config: SetConfig): SetPlan;
    run(_ctx: RunContext, params: Params, config: SetConfig): StepResult;
}
export {};
