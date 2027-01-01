import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type ParamSpec, type TextConfig, TextOperation } from '../Schemas/index.js';
export declare class TextHandler implements EntryHandler<TextConfig> {
    static readonly TYPE = "Text";
    static readonly MAX_REGEX = 500;
    readonly type = "Text";
    readonly version = 1;
    readonly category = "text";
    readonly configSchema: import("vts").ObjectSchema<{
        operation: import("vts").EnumSchema<TextOperation>;
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        start: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        end: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        search: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        replacement: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        regex: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        all: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        separator: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: TextConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: TextConfig): TextConfig;
    static regex(source: string, config: TextConfig, global: boolean): RegExp;
    static pattern(search: string, config: TextConfig, global: boolean): RegExp;
    static apply(value: unknown, config: TextConfig): unknown;
    run(ctx: RunContext, params: Params, config: TextConfig): StepResult;
}
