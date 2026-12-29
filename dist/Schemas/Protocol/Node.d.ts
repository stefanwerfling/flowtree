import { ExtractSchemaResultType } from 'vts';
export declare const SchemaNodeHandlerInfo: import("vts").ObjectSchema<{
    type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    versions: import("vts").ArraySchema<import("vts").NumberSchema>;
}>;
export type NodeHandlerInfo = ExtractSchemaResultType<typeof SchemaNodeHandlerInfo>;
export declare const SchemaNodeLimits: import("vts").ObjectSchema<{
    maxConcurrency: import("vts").OptionalSchema<import("vts").NumberSchema>;
    maxPayload: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type NodeLimits = ExtractSchemaResultType<typeof SchemaNodeLimits>;
export declare const SchemaNodeHello: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    handlers: import("vts").ArraySchema<import("vts").ObjectSchema<{
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        versions: import("vts").ArraySchema<import("vts").NumberSchema>;
    }>>;
    credentials: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>;
    labels: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    limits: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        maxConcurrency: import("vts").OptionalSchema<import("vts").NumberSchema>;
        maxPayload: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>>;
    load: import("vts").NumberSchema;
}>;
export type NodeHello = ExtractSchemaResultType<typeof SchemaNodeHello>;
export declare const SchemaNodeHeartbeat: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    at: import("vts").NumberSchema;
    load: import("vts").NumberSchema;
    running: import("vts").NumberSchema;
    draining: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type NodeHeartbeat = ExtractSchemaResultType<typeof SchemaNodeHeartbeat>;
