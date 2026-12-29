import {ExtractSchemaResultType, Vts} from 'vts';

/**
 * Schema of RecordUnknown
 * Map of string keys to any JSON value
 */
export const SchemaRecordUnknown = Vts.object2(Vts.string(), Vts.unknown());

/**
 * Type of schema RecordUnknown
 */
export type RecordUnknown = ExtractSchemaResultType<typeof SchemaRecordUnknown>;

/**
 * Schema of RecordString
 * Map of string keys to strings
 */
export const SchemaRecordString = Vts.object2(Vts.string(), Vts.string());

/**
 * Type of schema RecordString
 */
export type RecordString = ExtractSchemaResultType<typeof SchemaRecordString>;