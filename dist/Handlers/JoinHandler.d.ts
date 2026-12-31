import { type JoinArrival, type JoinConfig, JoinMerge, JoinMode, JoinRest, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, JoinDecision, JoinView, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export declare class JoinHandler implements EntryHandler<JoinConfig> {
    readonly type = "Join";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        mode: import("vts").OptionalSchema<import("vts").EnumSchema<JoinMode>>;
        count: import("vts").OptionalSchema<import("vts").NumberSchema>;
        merge: import("vts").OptionalSchema<import("vts").EnumSchema<JoinMerge>>;
        key: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
        rest: import("vts").OptionalSchema<import("vts").EnumSchema<JoinRest>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    static merge(arrived: readonly JoinArrival[], merge: JoinMerge, key: string): Params;
    outputs(config: JoinConfig): readonly PortDefinition[];
    params(config: JoinConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: JoinConfig): JoinConfig;
    run(_ctx: RunContext, params: Params): StepResult;
    join(view: JoinView, config: JoinConfig): JoinDecision;
}
