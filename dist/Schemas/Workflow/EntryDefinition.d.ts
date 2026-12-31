import { ExtractSchemaResultType } from 'vts';
export declare const SchemaEntryUi: import("vts").ObjectSchema<{
    x: import("vts").OptionalSchema<import("vts").NumberSchema>;
    y: import("vts").OptionalSchema<import("vts").NumberSchema>;
    color: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    border: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    connector: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    icon: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    note: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type EntryUi = ExtractSchemaResultType<typeof SchemaEntryUi>;
export declare const SchemaEntryDefinition: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    typeVersion: import("vts").NumberSchema;
    name: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    config: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    credentials: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>>;
    settings: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
        deadline: import("vts").OptionalSchema<import("vts").NumberSchema>;
        retry: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            max: import("vts").NumberSchema;
            delay: import("vts").NumberSchema;
            backoff: import("vts").OptionalSchema<import("vts").NumberSchema>;
        }>>;
        onError: import("vts").OptionalSchema<import("vts").EnumSchema<import("./EntrySettings.js").EntryOnError>>;
        breakpoint: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NullSchema | import("vts").EnumSchema<import("./EntrySettings.js").EntryBreakpoint>>>;
        placement: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            mode: import("vts").EnumSchema<import("./EntrySettings.js").PlacementMode>;
            node: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            labels: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        }>>;
    }>>;
    ui: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        x: import("vts").OptionalSchema<import("vts").NumberSchema>;
        y: import("vts").OptionalSchema<import("vts").NumberSchema>;
        color: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        border: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        connector: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        icon: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        note: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>>;
    meta: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
}>;
export type EntryDefinition = ExtractSchemaResultType<typeof SchemaEntryDefinition>;
