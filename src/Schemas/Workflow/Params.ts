import {ExtractSchemaResultType, Vts} from 'vts';

/**
 * Enum ParamType
 */
export enum ParamType {
    'string' = 'string',
    'number' = 'number',
    'boolean' = 'boolean',
    'date' = 'date',
    'object' = 'object',
    'array' = 'array',
    'unknown' = 'unknown',
}

/**
 * Enum ConfigWidget
 */
export enum ConfigWidget {
    'path' = 'path',
    'paths' = 'paths',
    'template' = 'template',
    'templateText' = 'templateText',
    'seconds' = 'seconds',
    'milliseconds' = 'milliseconds',
    'timestampMs' = 'timestampMs',
    'valueMap' = 'valueMap',
    'copyMap' = 'copyMap',
    'renameMap' = 'renameMap',
    'textMap' = 'textMap',
}

/**
 * Schema of ParamSpec
 * A param known at design time (output of an entry, start or task form)
 */
export const SchemaParamSpec = Vts.object({
    path: Vts.string({description: 'Param path, e.g. order.total'}),
    type: Vts.enum(ParamType),
    label: Vts.optional(Vts.string({description: 'Label (e.g. the form field label)'})),
    description: Vts.optional(Vts.string({description: 'Description'})),
    source: Vts.optional(Vts.string({description: 'Entry id that sets the param'})),
    partial: Vts.optional(Vts.boolean({description: 'Not set on every path to the entry'})),
}, {
    description: 'A param known at design time (output of an entry, start or task form)',
});

/**
 * Type of schema ParamSpec
 */
export type ParamSpec = ExtractSchemaResultType<typeof SchemaParamSpec>;

/**
 * Schema of ConfigFieldHint
 * UI hint of a config field of an entry type: a readable label and / or an input widget (value pickers, durations, tables instead of free text or JSON)
 */
export const SchemaConfigFieldHint = Vts.object({
    path: Vts.string({description: 'Config path, e.g. field or due.at'}),
    widget: Vts.optional(Vts.enum(ConfigWidget)),
    label: Vts.optional(Vts.string({description: 'Readable label of the field (English, the UI translates known texts)'})),
}, {
    description: 'UI hint of a config field of an entry type: a readable label and / or an input widget (value pickers, durations, tables instead of free text or JSON)',
});

/**
 * Type of schema ConfigFieldHint
 */
export type ConfigFieldHint = ExtractSchemaResultType<typeof SchemaConfigFieldHint>;