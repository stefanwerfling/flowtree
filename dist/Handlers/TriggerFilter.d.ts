import type { Params } from '../Runtime/Params.js';
import type { ConditionConfig } from '../Schemas/index.js';
export declare class TriggerFilter {
    static matches(filter: ConditionConfig | undefined, params: Params): boolean;
    static issues(filter: ConditionConfig | undefined): string[];
}
