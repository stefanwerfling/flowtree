import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type ParamSpec, type SortConfig, SortDirection, type SortKey, SortKind } from '../Schemas/index.js';
export declare class SortHandler implements EntryHandler<SortConfig> {
    static readonly TYPE = "Sort";
    protected static readonly _COLLATOR: Intl.Collator;
    readonly type = "Sort";
    readonly version = 1;
    readonly category = "list";
    readonly configSchema: import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        keys: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            path: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            direction: import("vts").OptionalSchema<import("vts").EnumSchema<SortDirection>>;
            kind: import("vts").OptionalSchema<import("vts").EnumSchema<SortKind>>;
        }>>>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: SortConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: SortConfig): SortConfig;
    static compare(a: unknown, b: unknown, key: SortKey): number;
    run(_ctx: RunContext, params: Params, config: SortConfig): StepResult;
}
