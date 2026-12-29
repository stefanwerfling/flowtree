import { Entry } from '../Entry.js';
import { EntryTypeRegistry } from '../EntryTypeRegistry.js';
import { Action } from './Action.js';
export class Start extends Action {
    _type = Entry.TYPE_START;
    _name = '';
    setName(name) {
        this._name = name;
    }
    getName() {
        return this._name;
    }
    execute(params = {}) {
        if (!this._setStart(params)) {
            return undefined;
        }
        const entry = this.getLinkObject();
        this._setEnd();
        return this._executeNext(entry, params);
    }
}
EntryTypeRegistry.register('Start', Start);
//# sourceMappingURL=Start.js.map