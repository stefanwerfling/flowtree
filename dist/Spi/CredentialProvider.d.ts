import type { CredentialRef } from '../Schemas/index.js';
import type { Secret } from './Secret.js';
export type CredentialScope = {
    readonly node: string;
    readonly tenant: string | null;
    readonly process: string;
    readonly workflow: string;
    readonly entry: string;
};
export type CredentialProvider = {
    has(ref: CredentialRef): boolean;
    resolve(ref: CredentialRef, scope: CredentialScope): Promise<Secret>;
    list?(): readonly CredentialRef[];
};
export type CredentialAccess = {
    has(name: string): boolean;
    get(name: string): Promise<Secret>;
};
