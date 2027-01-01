// New: filter of the triggers (a Condition on the start params)
import type {Params} from '../Runtime/Params.js';
import type {ConditionConfig} from '../Schemas/index.js';
import {ConditionHandler} from './ConditionHandler.js';

/**
 * TriggerFilter - the optional `filter` of a trigger config (Schedule, ErrorTrigger, the Webhook of the host): a
 * Condition evaluated on the params the process would start with; the trigger starts nothing when it does not hold.
 */
export class TriggerFilter {

    /**
     * Whether the trigger may start (no filter: always).
     * @param {ConditionConfig|undefined} filter
     * @param {Params} params
     * @returns {boolean}
     */
    public static matches(filter: ConditionConfig | undefined, params: Params): boolean {
        return filter === undefined || ConditionHandler.matches(params, filter);
    }

    /**
     * Problems of a filter, prefixed with "filter: " (for compile() of the trigger handlers).
     * @param {ConditionConfig|undefined} filter
     * @returns {string[]}
     */
    public static issues(filter: ConditionConfig | undefined): string[] {
        return filter === undefined ? [] : ConditionHandler.issues(filter).map((issue: string): string => `filter: ${issue}`);
    }

}