import { ExtractSchemaResultType } from 'vts';
import { ConditionMatch } from './Basic.js';
export declare enum SortDirection {
    'asc' = "asc",
    'desc' = "desc"
}
export declare enum SortKind {
    'auto' = "auto",
    'number' = "number",
    'text' = "text",
    'date' = "date"
}
export declare enum LimitFrom {
    'first' = "first",
    'last' = "last"
}
export declare const SchemaSortKey: import("vts").ObjectSchema<{
    path: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    direction: import("vts").OptionalSchema<import("vts").EnumSchema<SortDirection>>;
    kind: import("vts").OptionalSchema<import("vts").EnumSchema<SortKind>>;
}>;
export type SortKey = ExtractSchemaResultType<typeof SchemaSortKey>;
export declare const SchemaFilterConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
    rules: import("vts").ArraySchema<import("vts").ObjectSchema<{
        field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        op: import("vts").OptionalSchema<import("vts").EnumSchema<import("./Basic.js").ConditionOperator>>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
        rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            op: import("vts").EnumSchema<import("./Basic.js").ConditionOperator>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        }>>>;
    }>>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    removed: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type FilterConfig = ExtractSchemaResultType<typeof SchemaFilterConfig>;
export declare const SchemaSortConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    keys: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        path: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        direction: import("vts").OptionalSchema<import("vts").EnumSchema<SortDirection>>;
        kind: import("vts").OptionalSchema<import("vts").EnumSchema<SortKind>>;
    }>>>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type SortConfig = ExtractSchemaResultType<typeof SchemaSortConfig>;
export declare const SchemaLimitConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    count: import("vts").NumberSchema;
    from: import("vts").OptionalSchema<import("vts").EnumSchema<LimitFrom>>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type LimitConfig = ExtractSchemaResultType<typeof SchemaLimitConfig>;
export declare const SchemaUniqueConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    paths: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    keepLast: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type UniqueConfig = ExtractSchemaResultType<typeof SchemaUniqueConfig>;
