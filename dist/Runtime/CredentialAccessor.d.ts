import type { CredentialRef } from '../Schemas/index.js';
import type { CredentialAccess, CredentialProvider, CredentialScope } from '../Spi/CredentialProvider.js';
import type { Secret } from '../Spi/Secret.js';
export declare class CredentialAccessor implements CredentialAccess {
    protected _refs: Readonly<Record<string, CredentialRef>>;
    protected _provider: CredentialProvider | null;
    protected _scope: CredentialScope;
    constructor(refs: Readonly<Record<string, CredentialRef>>, provider: CredentialProvider | null, scope: CredentialScope);
    has(name: string): boolean;
    get(name: string): Promise<Secret>;
}
