export class EntryPluginBase {
    _info;
    constructor(info, _host) {
        this._info = info;
    }
    getName() {
        return this._info.definition.name;
    }
    getManifest() {
        return this._info.definition;
    }
    async onEnable() {
        return true;
    }
    async onDisable() {
        return true;
    }
}
//# sourceMappingURL=EntryPluginBase.js.map