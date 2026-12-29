import { ExtractSchemaResultType } from 'vts';
export declare const SchemaCredentialRef: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type CredentialRef = ExtractSchemaResultType<typeof SchemaCredentialRef>;
export declare const SchemaRecordCredentialRef: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>>;
export type RecordCredentialRef = ExtractSchemaResultType<typeof SchemaRecordCredentialRef>;
