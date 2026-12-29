import type { CredentialRef } from '../Schemas/index.js';
import type { CredentialProvider, CredentialScope } from './CredentialProvider.js';
import { Secret } from './Secret.js';
export type MemoryCredential = {
    id: string;
    type: string;
    value: unknown;
    tenants?: readonly string[];
};
export declare class MemoryCredentialProvider implements CredentialProvider {
    protected _credentials: Map<string, MemoryCredential>;
    protected _audit: ((ref: CredentialRef, scope: CredentialScope, granted: boolean) => void) | null;
    constructor(credentials?: readonly MemoryCredential[], audit?: ((ref: CredentialRef, scope: CredentialScope, granted: boolean) => void) | null);
    set(credential: MemoryCredential): void;
    delete(id: string): void;
    has(ref: CredentialRef): boolean;
    resolve(ref: CredentialRef, scope: CredentialScope): Promise<Secret>;
    list(): readonly CredentialRef[];
}
