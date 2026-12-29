import { ExtractSchemaResultType } from 'vts';
export declare const SchemaEdgeFrom: import("vts").ObjectSchema<{
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type EdgeFrom = ExtractSchemaResultType<typeof SchemaEdgeFrom>;
export declare const SchemaEdgeTo: import("vts").ObjectSchema<{
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    port: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type EdgeTo = ExtractSchemaResultType<typeof SchemaEdgeTo>;
export declare const SchemaEdgeTarget: import("vts").ObjectSchema<{
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    workflow: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type EdgeTarget = ExtractSchemaResultType<typeof SchemaEdgeTarget>;
export declare const SchemaEdgeDefinition: import("vts").ObjectSchema<{
    from: import("vts").ObjectSchema<{
        entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>;
    to: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        port: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>>;
    target: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        workflow: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>>;
}>;
export type EdgeDefinition = ExtractSchemaResultType<typeof SchemaEdgeDefinition>;
