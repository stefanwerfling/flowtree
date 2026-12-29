// New: RunContext.credentials implementation
import type {CredentialRef} from '../Schemas/index.js';
import type {CredentialAccess, CredentialProvider, CredentialScope} from '../Spi/CredentialProvider.js';
import type {Secret} from '../Spi/Secret.js';

/**
 * CredentialAccessor - credentials of one entry, resolved on the executing node.
 */
export class CredentialAccessor implements CredentialAccess {

    protected _refs: Readonly<Record<string, CredentialRef>>;

    protected _provider: CredentialProvider | null;

    protected _scope: CredentialScope;

    /**
     * Constructor.
     * @param {Record<string, CredentialRef>} refs
     * @param {CredentialProvider|null} provider
     * @param {CredentialScope} scope
     */
    public constructor(refs: Readonly<Record<string, CredentialRef>>, provider: CredentialProvider | null, scope: CredentialScope) {
        this._refs = refs;
        this._provider = provider;
        this._scope = scope;
    }

    public has(name: string): boolean {
        return Object.hasOwn(this._refs, name);
    }

    public async get(name: string): Promise<Secret> {
        if (!Object.hasOwn(this._refs, name)) {
            throw new Error(`entry "${this._scope.entry}" has no credential "${name}"`);
        }

        if (this._provider === null) {
            throw new Error(`no credential provider on node "${this._scope.node}"`);
        }

        return this._provider.resolve(this._refs[name], this._scope);
    }

}