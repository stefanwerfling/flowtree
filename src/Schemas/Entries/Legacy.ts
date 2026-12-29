import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordString} from '../Workflow/Common.js';

/**
 * Schema of EqualConfig
 * Config of Equal (format 1): ports true / false
 */
export const SchemaEqualConfig = Vts.object({
    checkField: Vts.string({description: 'Param name'}),
    checkValue: Vts.string({description: 'Value, compared case-insensitive as string'}),
}, {
    description: 'Config of Equal (format 1): ports true / false',
});

/**
 * Type of schema EqualConfig
 */
export type EqualConfig = ExtractSchemaResultType<typeof SchemaEqualConfig>;

/**
 * Schema of FieldToConfig
 * Config of FieldTo (format 1): renames params
 */
export const SchemaFieldToConfig = Vts.object({
    fieldTo: SchemaRecordString,
}, {
    description: 'Config of FieldTo (format 1): renames params',
});

/**
 * Type of schema FieldToConfig
 */
export type FieldToConfig = ExtractSchemaResultType<typeof SchemaFieldToConfig>;