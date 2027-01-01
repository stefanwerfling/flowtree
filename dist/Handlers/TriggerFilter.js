import { ConditionHandler } from './ConditionHandler.js';
export class TriggerFilter {
    static matches(filter, params) {
        return filter === undefined || ConditionHandler.matches(params, filter);
    }
    static issues(filter) {
        return filter === undefined ? [] : ConditionHandler.issues(filter).map((issue) => `filter: ${issue}`);
    }
}
//# sourceMappingURL=TriggerFilter.js.map