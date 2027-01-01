import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, DateOperation, DateRound, type DateTimeConfig, DateUnit, type ParamSpec } from '../Schemas/index.js';
export declare class DateTimeHandler implements EntryHandler<DateTimeConfig> {
    static readonly TYPE = "DateTime";
    readonly type = "DateTime";
    readonly version = 1;
    readonly category = "date";
    readonly configSchema: import("vts").ObjectSchema<{
        operation: import("vts").EnumSchema<DateOperation>;
        field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        amount: import("vts").OptionalSchema<import("vts").NumberSchema>;
        amountFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        unit: import("vts").OptionalSchema<import("vts").EnumSchema<DateUnit>>;
        format: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        timezone: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        to: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        round: import("vts").OptionalSchema<import("vts").EnumSchema<DateRound>>;
        region: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    static target(config: DateTimeConfig): string;
    params(config: DateTimeConfig, input: readonly ParamSpec[], port: string): ParamSpec[];
    compile(config: DateTimeConfig): DateTimeConfig;
    static parts(ms: number, zone?: string): Record<string, unknown>;
    static compute(config: DateTimeConfig, params: Params, now: number): unknown;
    run(ctx: RunContext, params: Params, config: DateTimeConfig): StepResult;
}
