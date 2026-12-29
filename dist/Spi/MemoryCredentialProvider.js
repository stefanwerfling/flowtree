import { Secret } from './Secret.js';
export class MemoryCredentialProvider {
    _credentials = new Map();
    _audit;
    constructor(credentials = [], audit = null) {
        this._audit = audit;
        for (const credential of credentials) {
            this.set(credential);
        }
    }
    set(credential) {
        this._credentials.set(credential.id, { ...credential });
    }
    delete(id) {
        this._credentials.delete(id);
    }
    has(ref) {
        return this._credentials.get(ref.id)?.type === ref.type;
    }
    async resolve(ref, scope) {
        const credential = this._credentials.get(ref.id);
        const granted = credential !== undefined && credential.type === ref.type &&
            (credential.tenants === undefined || (scope.tenant !== null && credential.tenants.includes(scope.tenant)));
        this._audit?.(ref, scope, granted);
        if (!granted) {
            throw new Error(`credential "${ref.id}" (${ref.type}) is not available on node "${scope.node}"`);
        }
        return new Secret(credential.value);
    }
    list() {
        return [...this._credentials.values()].map((c) => ({ id: c.id, type: c.type }));
    }
}
//# sourceMappingURL=MemoryCredentialProvider.js.map