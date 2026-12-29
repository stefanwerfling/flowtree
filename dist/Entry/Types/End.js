import { WorkflowManager } from '../../WorkflowManager.js';
import { Entry } from '../Entry.js';
import { EntryTypeRegistry } from '../EntryTypeRegistry.js';
import { Action } from './Action.js';
export class End extends Action {
    _type = Entry.TYPE_END;
    _result = {};
    execute(params = {}) {
        if (!this._setStart(params)) {
            return undefined;
        }
        this._result = params;
        this._setEnd();
        WorkflowManager.getInstance().getActivProcess()?.setWorkflowEnd(this);
        return undefined;
    }
    getResult() {
        return this._result;
    }
}
EntryTypeRegistry.register('End', End);
//# sourceMappingURL=End.js.map