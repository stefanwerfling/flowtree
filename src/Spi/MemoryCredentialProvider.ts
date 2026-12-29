// New: in-memory credential vault
import type {CredentialRef} from '../Schemas/index.js';
import type {CredentialProvider, CredentialScope} from './CredentialProvider.js';
import {Secret} from './Secret.js';

/**
 * Stored credential.
 */
export type MemoryCredential = {
    id: string;
    type: string;
    value: unknown;

    /**
     * Allowed tenants (omitted = all).
     */
    tenants?: readonly string[];
};

/**
 * MemoryCredentialProvider - credentials in memory (tests, embedded use). Resolves only matching id + type and, if
 * set, an allowed tenant; every resolve is reported to the optional audit callback.
 */
export class MemoryCredentialProvider implements CredentialProvider {

    protected _credentials: Map<string, MemoryCredential> = new Map<string, MemoryCredential>();

    protected _audit: ((ref: CredentialRef, scope: CredentialScope, granted: boolean) => void) | null;

    /**
     * Constructor.
     * @param {MemoryCredential[]} credentials
     * @param {Function} audit
     */
    public constructor(credentials: readonly MemoryCredential[] = [], audit: ((ref: CredentialRef, scope: CredentialScope, granted: boolean) => void) | null = null) {
        this._audit = audit;

        for (const credential of credentials) {
            this.set(credential);
        }
    }

    /**
     * Add or replace a credential.
     * @param {MemoryCredential} credential
     */
    public set(credential: MemoryCredential): void {
        this._credentials.set(credential.id, {...credential});
    }

    /**
     * Remove a credential.
     * @param {string} id
     */
    public delete(id: string): void {
        this._credentials.delete(id);
    }

    public has(ref: CredentialRef): boolean {
        return this._credentials.get(ref.id)?.type === ref.type;
    }

    public async resolve(ref: CredentialRef, scope: CredentialScope): Promise<Secret> {
        const credential = this._credentials.get(ref.id);
        const granted = credential !== undefined && credential.type === ref.type &&
            (credential.tenants === undefined || (scope.tenant !== null && credential.tenants.includes(scope.tenant)));

        this._audit?.(ref, scope, granted);

        if (!granted) {
            throw new Error(`credential "${ref.id}" (${ref.type}) is not available on node "${scope.node}"`);
        }

        return new Secret(credential.value);
    }

    public list(): readonly CredentialRef[] {
        return [...this._credentials.values()].map((c: MemoryCredential): CredentialRef => ({id: c.id, type: c.type}));
    }

}