import { Entry } from '../Entry.js';
import { EntryTypeRegistry } from '../EntryTypeRegistry.js';
export class Connector extends Entry {
    static LINK_CONNECTOR = 'connector';
    _type = Entry.TYPE_CONNECTOR;
    setStart(start) {
        const link = this._links.getLinkByName(Connector.LINK_CONNECTOR);
        const id = typeof start === 'string' ? start : start.getId();
        if (link === null) {
            this._links.addLinkTo(Connector.LINK_CONNECTOR, id);
        }
        else {
            link.setEntryId(id);
        }
    }
    getStartId() {
        return this._links.getLinkByName(Connector.LINK_CONNECTOR)?.getEntryId() ?? null;
    }
    execute(params) {
        if (!this._setStart(params)) {
            return undefined;
        }
        this._setEnd();
        return this._executeNext(this.getLinkObject(Connector.LINK_CONNECTOR), params);
    }
    acceptLinks() {
        return [Connector.LINK_CONNECTOR];
    }
}
EntryTypeRegistry.register('Connector', Connector);
//# sourceMappingURL=Connector.js.map