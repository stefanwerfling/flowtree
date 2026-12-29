import { ExtractSchemaResultType } from 'vts';
export declare const SchemaEntryParamV1: import("vts").ObjectSchema<{
    id: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    value: import("vts").UnknownSchema;
}>;
export type EntryParamV1 = ExtractSchemaResultType<typeof SchemaEntryParamV1>;
export declare const SchemaEntryLinkV1: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    entryid: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type EntryLinkV1 = ExtractSchemaResultType<typeof SchemaEntryLinkV1>;
export declare const SchemaEntryV1: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    class: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    groupid: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    description: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    params: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        value: import("vts").UnknownSchema;
    }>>;
    links: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        entryid: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    position_x: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    position_y: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    version: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    start_type: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    end_status: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    parent_id: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    use_as_entry: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type EntryV1 = ExtractSchemaResultType<typeof SchemaEntryV1>;
export declare const SchemaWorkflowV1: import("vts").ObjectSchema<{
    id: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    count: import("vts").NumberSchema;
    entrys: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        class: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        groupid: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        description: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        params: import("vts").ArraySchema<import("vts").ObjectSchema<{
            id: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            value: import("vts").UnknownSchema;
        }>>;
        links: import("vts").ArraySchema<import("vts").ObjectSchema<{
            id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            entryid: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>>;
        timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
        position_x: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        position_y: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        version: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        start_type: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        end_status: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        parent_id: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        use_as_entry: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>>;
}>;
export type WorkflowV1 = ExtractSchemaResultType<typeof SchemaWorkflowV1>;
