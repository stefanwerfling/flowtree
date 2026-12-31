import { ExtractSchemaResultType } from 'vts';
export declare enum ParamType {
    'string' = "string",
    'number' = "number",
    'boolean' = "boolean",
    'date' = "date",
    'object' = "object",
    'array' = "array",
    'unknown' = "unknown"
}
export declare enum ConfigWidget {
    'path' = "path",
    'paths' = "paths",
    'template' = "template",
    'templateText' = "templateText",
    'seconds' = "seconds",
    'milliseconds' = "milliseconds",
    'timestampMs' = "timestampMs",
    'valueMap' = "valueMap",
    'copyMap' = "copyMap",
    'renameMap' = "renameMap",
    'textMap' = "textMap"
}
export declare const SchemaParamSpec: import("vts").ObjectSchema<{
    path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").EnumSchema<ParamType>;
    label: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    source: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    partial: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type ParamSpec = ExtractSchemaResultType<typeof SchemaParamSpec>;
export declare const SchemaConfigFieldHint: import("vts").ObjectSchema<{
    path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    widget: import("vts").OptionalSchema<import("vts").EnumSchema<ConfigWidget>>;
    label: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type ConfigFieldHint = ExtractSchemaResultType<typeof SchemaConfigFieldHint>;
