// New: credential SPI (values stay on the node that owns the vault)
import type {CredentialRef} from '../Schemas/index.js';
import type {Secret} from './Secret.js';

/**
 * Who asks for a credential (audit, rules).
 */
export type CredentialScope = {
    readonly node: string;
    readonly tenant: string | null;
    readonly process: string;
    readonly workflow: string;
    readonly entry: string;
};

/**
 * Vault of a node.
 */
export type CredentialProvider = {

    /**
     * The credential exists here (routing: credential affinity).
     */
    has(ref: CredentialRef): boolean;

    /**
     * Value of a credential; rejects if it is unknown or the scope is not allowed.
     */
    resolve(ref: CredentialRef, scope: CredentialScope): Promise<Secret>;

    /**
     * References of all credentials (NodeHello), never values.
     */
    list?(): readonly CredentialRef[];
};

/**
 * Access of a handler to the credentials of its entry (RunContext.credentials).
 */
export type CredentialAccess = {

    /**
     * The entry has a credential reference with this name.
     */
    has(name: string): boolean;

    /**
     * Resolve the credential referenced under this name on the executing node.
     */
    get(name: string): Promise<Secret>;
};