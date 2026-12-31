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