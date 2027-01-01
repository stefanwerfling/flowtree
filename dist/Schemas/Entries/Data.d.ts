import { ExtractSchemaResultType } from 'vts';
export declare enum JsonMode {
    'parse' = "parse",
    'stringify' = "stringify"
}
export declare enum TextOperation {
    'between' = "between",
    'replace' = "replace",
    'upper' = "upper",
    'lower' = "lower",
    'capitalize' = "capitalize",
    'trim' = "trim",
    'match' = "match",
    'extract' = "extract",
    'split' = "split",
    'join' = "join",
    'length' = "length"
}
export declare enum DateOperation {
    'now' = "now",
    'add' = "add",
    'subtract' = "subtract",
    'format' = "format",
    'parts' = "parts",
    'between' = "between",
    'round' = "round",
    'info' = "info"
}
export declare enum DateUnit {
    'milliseconds' = "milliseconds",
    'seconds' = "seconds",
    'minutes' = "minutes",
    'hours' = "hours",
    'days' = "days",
    'weeks' = "weeks",
    'months' = "months",
    'years' = "years"
}
export declare enum DateRound {
    'down' = "down",
    'up' = "up",
    'nearest' = "nearest"
}
export declare enum DebugLevel {
    'severe' = "severe",
    'warning' = "warning",
    'info' = "info",
    'config' = "config",
    'fine' = "fine"
}
export declare enum GlobalDataMode {
    'get' = "get",
    'set' = "set",
    'delete' = "delete"
}
export declare const SchemaFieldsConfig: import("vts").ObjectSchema<{
    rename: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    remove: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    keep: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type FieldsConfig = ExtractSchemaResultType<typeof SchemaFieldsConfig>;
export declare const SchemaJsonConfig: import("vts").ObjectSchema<{
    mode: import("vts").EnumSchema<JsonMode>;
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    pretty: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type JsonConfig = ExtractSchemaResultType<typeof SchemaJsonConfig>;
export declare const SchemaTextConfig: import("vts").ObjectSchema<{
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
export type TextConfig = ExtractSchemaResultType<typeof SchemaTextConfig>;
export declare const SchemaDateTimeConfig: import("vts").ObjectSchema<{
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
export type DateTimeConfig = ExtractSchemaResultType<typeof SchemaDateTimeConfig>;
export declare const SchemaCalculateConfig: import("vts").ObjectSchema<{
    formula: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    decimals: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type CalculateConfig = ExtractSchemaResultType<typeof SchemaCalculateConfig>;
export declare const SchemaStopErrorConfig: import("vts").ObjectSchema<{
    message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type StopErrorConfig = ExtractSchemaResultType<typeof SchemaStopErrorConfig>;
export declare const SchemaCounterConfig: import("vts").ObjectSchema<{
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    step: import("vts").OptionalSchema<import("vts").NumberSchema>;
    start: import("vts").OptionalSchema<import("vts").NumberSchema>;
    reset: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type CounterConfig = ExtractSchemaResultType<typeof SchemaCounterConfig>;
export declare const SchemaMaxTryConfig: import("vts").ObjectSchema<{
    max: import("vts").NumberSchema;
    name: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    keep: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type MaxTryConfig = ExtractSchemaResultType<typeof SchemaMaxTryConfig>;
export declare const SchemaJumpConfig: import("vts").ObjectSchema<{
    anchor: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type JumpConfig = ExtractSchemaResultType<typeof SchemaJumpConfig>;
export declare const SchemaAnchorConfig: import("vts").ObjectSchema<{
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type AnchorConfig = ExtractSchemaResultType<typeof SchemaAnchorConfig>;
export declare const SchemaDebugConfig: import("vts").ObjectSchema<{
    message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    level: import("vts").OptionalSchema<import("vts").EnumSchema<DebugLevel>>;
    params: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type DebugConfig = ExtractSchemaResultType<typeof SchemaDebugConfig>;
export declare const SchemaGlobalDataConfig: import("vts").ObjectSchema<{
    mode: import("vts").EnumSchema<GlobalDataMode>;
    values: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type GlobalDataConfig = ExtractSchemaResultType<typeof SchemaGlobalDataConfig>;
