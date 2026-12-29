import { ExtractSchemaResultType } from 'vts';
export declare const SchemaEqualConfig: import("vts").ObjectSchema<{
    checkField: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    checkValue: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type EqualConfig = ExtractSchemaResultType<typeof SchemaEqualConfig>;
export declare const SchemaFieldToConfig: import("vts").ObjectSchema<{
    fieldTo: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type FieldToConfig = ExtractSchemaResultType<typeof SchemaFieldToConfig>;
