import {ExtractSchemaResultType, Vts} from 'vts';

/**
 * Schema of CredentialRef
 * Reference to a credential in the vault of the owner node, never the value
 */
export const SchemaCredentialRef = Vts.object({
    id: Vts.string({description: 'Id of the credential in the vault'}),
    type: Vts.string({description: 'Credential type, e.g. smtp or oauth2'}),
}, {
    description: 'Reference to a credential in the vault of the owner node, never the value',
});

/**
 * Type of schema CredentialRef
 */
export type CredentialRef = ExtractSchemaResultType<typeof SchemaCredentialRef>;

/**
 * Schema of RecordCredentialRef
 * Credential references by the name the entry handler declares
 */
export const SchemaRecordCredentialRef = Vts.object2(Vts.string(), SchemaCredentialRef);

/**
 * Type of schema RecordCredentialRef
 */
export type RecordCredentialRef = ExtractSchemaResultType<typeof SchemaRecordCredentialRef>;