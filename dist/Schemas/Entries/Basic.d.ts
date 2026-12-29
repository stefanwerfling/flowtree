import { ExtractSchemaResultType } from 'vts';
export declare enum ConditionOperator {
    'eq' = "eq",
    'ne' = "ne",
    'gt' = "gt",
    'gte' = "gte",
    'lt' = "lt",
    'lte' = "lte",
    'exists' = "exists",
    'empty' = "empty",
    'in' = "in",
    'contains' = "contains",
    'regex' = "regex"
}
export declare enum JoinMode {
    'all' = "all",
    'any' = "any",
    'count' = "count"
}
export declare enum JoinMerge {
    'array' = "array",
    'object' = "object",
    'first' = "first"
}
export declare enum JoinRest {
    'cancel' = "cancel",
    'continue' = "continue"
}
export declare const SchemaEndConfig: import("vts").ObjectSchema<{
    terminate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type EndConfig = ExtractSchemaResultType<typeof SchemaEndConfig>;
export declare const SchemaConditionConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    op: import("vts").EnumSchema<ConditionOperator>;
    value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type ConditionConfig = ExtractSchemaResultType<typeof SchemaConditionConfig>;
export declare const SchemaSwitchCase: import("vts").ObjectSchema<{
    port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    value: import("vts").UnknownSchema;
}>;
export type SwitchCase = ExtractSchemaResultType<typeof SchemaSwitchCase>;
export declare const SchemaSwitchConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    cases: import("vts").ArraySchema<import("vts").ObjectSchema<{
        port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        value: import("vts").UnknownSchema;
    }>>;
    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type SwitchConfig = ExtractSchemaResultType<typeof SchemaSwitchConfig>;
export declare const SchemaSetConfig: import("vts").ObjectSchema<{
    values: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    copy: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    remove: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    keepOnly: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type SetConfig = ExtractSchemaResultType<typeof SchemaSetConfig>;
export declare const SchemaSplitConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    batchSize: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type SplitConfig = ExtractSchemaResultType<typeof SchemaSplitConfig>;
export declare const SchemaJoinConfig: import("vts").ObjectSchema<{
    mode: import("vts").OptionalSchema<import("vts").EnumSchema<JoinMode>>;
    count: import("vts").OptionalSchema<import("vts").NumberSchema>;
    merge: import("vts").OptionalSchema<import("vts").EnumSchema<JoinMerge>>;
    key: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    rest: import("vts").OptionalSchema<import("vts").EnumSchema<JoinRest>>;
}>;
export type JoinConfig = ExtractSchemaResultType<typeof SchemaJoinConfig>;
export declare const SchemaAggregateConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type AggregateConfig = ExtractSchemaResultType<typeof SchemaAggregateConfig>;
export declare const SchemaWaitConfig: import("vts").ObjectSchema<{
    seconds: import("vts").OptionalSchema<import("vts").NumberSchema>;
    until: import("vts").OptionalSchema<import("vts").NumberSchema>;
    event: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type WaitConfig = ExtractSchemaResultType<typeof SchemaWaitConfig>;
export declare const SchemaSubWorkflowConfig: import("vts").ObjectSchema<{
    workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").OptionalSchema<import("vts").NumberSchema>;
    start: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type SubWorkflowConfig = ExtractSchemaResultType<typeof SchemaSubWorkflowConfig>;
