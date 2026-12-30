import { ExtractSchemaResultType } from 'vts';
export declare enum FormFieldType {
    'text' = "text",
    'textarea' = "textarea",
    'number' = "number",
    'boolean' = "boolean",
    'date' = "date",
    'datetime' = "datetime",
    'select' = "select",
    'multiselect' = "multiselect",
    'user' = "user",
    'info' = "info",
    'file' = "file"
}
export declare const SchemaFormFieldOption: import("vts").ObjectSchema<{
    value: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type FormFieldOption = ExtractSchemaResultType<typeof SchemaFormFieldOption>;
export declare const SchemaFormFieldCondition: import("vts").ObjectSchema<{
    key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    equals: import("vts").UnknownSchema;
}>;
export type FormFieldCondition = ExtractSchemaResultType<typeof SchemaFormFieldCondition>;
export declare const SchemaFormField: import("vts").ObjectSchema<{
    key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").EnumSchema<FormFieldType>;
    label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    help: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    required: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    default: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    options: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        value: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>>;
    min: import("vts").OptionalSchema<import("vts").NumberSchema>;
    max: import("vts").OptionalSchema<import("vts").NumberSchema>;
    pattern: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    readOnly: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    visibleIf: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        equals: import("vts").UnknownSchema;
    }>>;
}>;
export type FormField = ExtractSchemaResultType<typeof SchemaFormField>;
export declare const SchemaFormSpec: import("vts").ObjectSchema<{
    fields: import("vts").ArraySchema<import("vts").ObjectSchema<{
        key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").EnumSchema<FormFieldType>;
        label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        help: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        required: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        default: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        options: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            value: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>>>;
        min: import("vts").OptionalSchema<import("vts").NumberSchema>;
        max: import("vts").OptionalSchema<import("vts").NumberSchema>;
        pattern: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        readOnly: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        visibleIf: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            equals: import("vts").UnknownSchema;
        }>>;
    }>>;
}>;
export type FormSpec = ExtractSchemaResultType<typeof SchemaFormSpec>;
