import { Entry } from '../Entry.js';
export class Action extends Entry {
    static LINK_ACTION = 'action';
    _type = Entry.TYPE_ACTION;
    addLink(_value, objectId) {
        super.addLink(Action.LINK_ACTION, objectId);
    }
    getLinkObject(_value = Action.LINK_ACTION) {
        return super.getLinkObject(Action.LINK_ACTION);
    }
}
//# sourceMappingURL=Action.js.map