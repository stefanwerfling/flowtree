import { Vts } from 'vts';
export const SchemaCredentialRef = Vts.object({
    id: Vts.string({ description: 'Id of the credential in the vault' }),
    type: Vts.string({ description: 'Credential type, e.g. smtp or oauth2' }),
}, {
    description: 'Reference to a credential in the vault of the owner node, never the value',
});
export const SchemaRecordCredentialRef = Vts.object2(Vts.string(), SchemaCredentialRef);
//# sourceMappingURL=Credential.js.map