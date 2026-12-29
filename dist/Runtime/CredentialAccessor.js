export class CredentialAccessor {
    _refs;
    _provider;
    _scope;
    constructor(refs, provider, scope) {
        this._refs = refs;
        this._provider = provider;
        this._scope = scope;
    }
    has(name) {
        return Object.hasOwn(this._refs, name);
    }
    async get(name) {
        if (!Object.hasOwn(this._refs, name)) {
            throw new Error(`entry "${this._scope.entry}" has no credential "${name}"`);
        }
        if (this._provider === null) {
            throw new Error(`no credential provider on node "${this._scope.node}"`);
        }
        return this._provider.resolve(this._refs[name], this._scope);
    }
}
//# sourceMappingURL=CredentialAccessor.js.map