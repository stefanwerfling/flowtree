import { ExtractSchemaResultType } from 'vts';
export declare enum EntryOnError {
    'stop' = "stop",
    'port' = "port"
}
export declare enum EntryBreakpoint {
    'before' = "before",
    'after' = "after"
}
export declare enum PlacementMode {
    'local-only' = "local-only",
    'prefer-local' = "prefer-local",
    'least-loaded' = "least-loaded",
    'any' = "any",
    'pinned' = "pinned",
    'label' = "label"
}
export declare const SchemaEntryRetry: import("vts").ObjectSchema<{
    max: import("vts").NumberSchema;
    delay: import("vts").NumberSchema;
    backoff: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type EntryRetry = ExtractSchemaResultType<typeof SchemaEntryRetry>;
export declare const SchemaPlacementHint: import("vts").ObjectSchema<{
    mode: import("vts").EnumSchema<PlacementMode>;
    node: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    labels: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type PlacementHint = ExtractSchemaResultType<typeof SchemaPlacementHint>;
export declare const SchemaEntrySettings: import("vts").ObjectSchema<{
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    deadline: import("vts").OptionalSchema<import("vts").NumberSchema>;
    retry: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        max: import("vts").NumberSchema;
        delay: import("vts").NumberSchema;
        backoff: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>>;
    onError: import("vts").OptionalSchema<import("vts").EnumSchema<EntryOnError>>;
    breakpoint: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NullSchema | import("vts").EnumSchema<EntryBreakpoint>>>;
    placement: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        mode: import("vts").EnumSchema<PlacementMode>;
        node: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        labels: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>>;
}>;
export type EntrySettings = ExtractSchemaResultType<typeof SchemaEntrySettings>;
