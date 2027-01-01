import { Vts } from 'vts';
import { SchemaFormSpec } from '../Workflow/Form.js';
import { SchemaRecordUnknown, SchemaRecordString } from '../Workflow/Common.js';
import { SchemaTaskOutcome, TaskPriority } from '../Process/Task.js';
export var ConditionOperator;
(function (ConditionOperator) {
    ConditionOperator["eq"] = "eq";
    ConditionOperator["ne"] = "ne";
    ConditionOperator["gt"] = "gt";
    ConditionOperator["gte"] = "gte";
    ConditionOperator["lt"] = "lt";
    ConditionOperator["lte"] = "lte";
    ConditionOperator["exists"] = "exists";
    ConditionOperator["empty"] = "empty";
    ConditionOperator["in"] = "in";
    ConditionOperator["contains"] = "contains";
    ConditionOperator["regex"] = "regex";
})(ConditionOperator || (ConditionOperator = {}));
export var JoinMode;
(function (JoinMode) {
    JoinMode["all"] = "all";
    JoinMode["any"] = "any";
    JoinMode["count"] = "count";
})(JoinMode || (JoinMode = {}));
export var JoinMerge;
(function (JoinMerge) {
    JoinMerge["array"] = "array";
    JoinMerge["object"] = "object";
    JoinMerge["first"] = "first";
})(JoinMerge || (JoinMerge = {}));
export var JoinRest;
(function (JoinRest) {
    JoinRest["cancel"] = "cancel";
    JoinRest["continue"] = "continue";
})(JoinRest || (JoinRest = {}));
export var ConditionMatch;
(function (ConditionMatch) {
    ConditionMatch["all"] = "all";
    ConditionMatch["any"] = "any";
})(ConditionMatch || (ConditionMatch = {}));
export const SchemaStartConfig = Vts.object({
    form: Vts.optional(SchemaFormSpec),
    description: Vts.optional(Vts.string({ description: 'Text shown above the start form, plain text' })),
}, {
    description: 'Config of Start (optional start form for people starting the workflow)',
});
export const SchemaEndConfig = Vts.object({
    terminate: Vts.optional(Vts.boolean({ description: 'End the whole process (cancel the other tokens)' })),
    outcome: Vts.optional(Vts.string({ description: 'Name of the outcome when the process ends here (a port of a calling SubWorkflow)' })),
}, {
    description: 'Config of End',
});
export const SchemaConditionLeaf = Vts.object({
    field: Vts.string({ description: 'Param path' }),
    op: Vts.enum(ConditionOperator),
    value: Vts.optional(Vts.unknown()),
    valueFrom: Vts.optional(Vts.string({ description: 'Param path of the value to compare with (instead of value)' })),
    ignoreCase: Vts.optional(Vts.boolean({ description: 'Compare strings case-insensitive' })),
}, {
    description: 'Rule inside a rule group: param, operator, value or valueFrom',
});
export const SchemaConditionRule = Vts.object({
    field: Vts.optional(Vts.string({ description: 'Param path' })),
    op: Vts.optional(Vts.enum(ConditionOperator)),
    value: Vts.optional(Vts.unknown()),
    valueFrom: Vts.optional(Vts.string({ description: 'Param path of the value to compare with (instead of value)' })),
    ignoreCase: Vts.optional(Vts.boolean({ description: 'Compare strings case-insensitive' })),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.optional(Vts.array(SchemaConditionLeaf)),
}, {
    description: 'Rule of a Condition: a comparison (field, op) or a group (match, rules)',
});
export const SchemaConditionConfig = Vts.object({
    field: Vts.optional(Vts.string({ description: 'Param path, e.g. order.total' })),
    op: Vts.optional(Vts.enum(ConditionOperator)),
    value: Vts.optional(Vts.unknown()),
    valueFrom: Vts.optional(Vts.string({ description: 'Param path of the value to compare with (instead of value)' })),
    ignoreCase: Vts.optional(Vts.boolean({ description: 'Compare strings case-insensitive' })),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.optional(Vts.array(SchemaConditionRule)),
}, {
    description: 'Config of Condition: ports true / false. Either one comparison (field, op) or rules (match all / any, one level of groups)',
});
export const SchemaSwitchCase = Vts.object({
    port: Vts.string({ description: 'Output port' }),
    value: Vts.optional(Vts.unknown()),
    op: Vts.optional(Vts.enum(ConditionOperator)),
    valueFrom: Vts.optional(Vts.string({ description: 'Param path of the value to compare with (instead of value)' })),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.optional(Vts.array(SchemaConditionRule)),
}, {
    description: 'Case of a Switch: the field compared with op (default equal) and value / valueFrom, or own rules (match, rules)',
});
export const SchemaSwitchConfig = Vts.object({
    field: Vts.optional(Vts.string({ description: 'Param path compared by the cases without own rules' })),
    cases: Vts.array(SchemaSwitchCase),
    ignoreCase: Vts.optional(Vts.boolean({ description: 'Compare strings case-insensitive' })),
}, {
    description: 'Config of Switch: one port per case + default, the first matching case wins',
});
export const SchemaSetConfig = Vts.object({
    values: Vts.optional(SchemaRecordUnknown),
    copy: Vts.optional(SchemaRecordString),
    remove: Vts.optional(Vts.array(Vts.string({ description: 'Paths to remove' }))),
    keepOnly: Vts.optional(Vts.array(Vts.string({ description: 'Keep only these top-level keys (applied first)' }))),
}, {
    description: 'Config of Set: params mapping (paths, no code)',
});
export const SchemaSplitConfig = Vts.object({
    field: Vts.string({ description: 'Param path of the array' }),
    as: Vts.optional(Vts.string({ description: 'Param name of the element, default item' })),
    batchSize: Vts.optional(Vts.number({ description: 'Elements per token (integer >= 1), default 1' })),
}, {
    description: 'Config of Split: one token per array element (port item, empty array: port empty)',
});
export const SchemaJoinConfig = Vts.object({
    mode: Vts.optional(Vts.enum(JoinMode)),
    count: Vts.optional(Vts.number({ description: 'Tokens for mode count' })),
    merge: Vts.optional(Vts.enum(JoinMerge)),
    key: Vts.optional(Vts.string({ description: 'Param name for merge array, default items' })),
    timeout: Vts.optional(Vts.number({ description: 'Ms after the first arrival, then emit what arrived on port timeout' })),
    rest: Vts.optional(Vts.enum(JoinRest)),
}, {
    description: 'Config of Join: collects the tokens of a split (ports action, timeout)',
});
export const SchemaAggregateConfig = Vts.object({
    field: Vts.string({ description: 'Param path to collect' }),
    as: Vts.optional(Vts.string({ description: 'Param name of the list, default the field name' })),
}, {
    description: 'Config of Aggregate: collects one field of all tokens of a split',
});
export const SchemaWaitConfig = Vts.object({
    seconds: Vts.optional(Vts.number({ description: 'Wait seconds' })),
    until: Vts.optional(Vts.number({ description: 'Wait until Unix ms' })),
    event: Vts.optional(Vts.string({ description: 'Wait for an event (resume)' })),
    timeout: Vts.optional(Vts.number({ description: 'Seconds to wait for the event, then port timeout' })),
}, {
    description: 'Config of Wait (port action, timeout when waiting for an event)',
});
export const SchemaSubWorkflowConfig = Vts.object({
    workflow: Vts.string({ description: 'Workflow id' }),
    version: Vts.optional(Vts.number({ description: 'Version, default the latest' })),
    start: Vts.optional(Vts.string({ description: 'Start entry id, default the first start' })),
    as: Vts.optional(Vts.string({ description: 'Param name for the child result, default merged into the params' })),
    outcomes: Vts.optional(Vts.array(Vts.string({ description: 'Outcomes of the child (End names) as own ports, default only action' }))),
}, {
    description: 'Config of SubWorkflow: runs a workflow as child process (port action, one port per outcome)',
});
export const SchemaUserTaskAssignees = Vts.object({
    users: Vts.optional(Vts.array(Vts.string({ description: 'User names' }))),
    groups: Vts.optional(Vts.array(Vts.string({ description: 'Group names' }))),
    roles: Vts.optional(Vts.array(Vts.string({ description: 'Role names' }))),
    expression: Vts.optional(Vts.string({ description: 'Text template giving user names (comma separated), e.g. {{params.manager}}' })),
}, {
    description: 'Candidates of a user task',
});
export const SchemaUserTaskDue = Vts.object({
    seconds: Vts.optional(Vts.number({ description: 'Seconds after the task was created' })),
    until: Vts.optional(Vts.number({ description: 'Unix ms' })),
    param: Vts.optional(Vts.string({ description: 'Param path with Unix ms or an ISO date' })),
}, {
    description: 'Due time of a user task (one of)',
});
export const SchemaUserTaskConfig = Vts.object({
    title: Vts.string({ description: 'Title, text template' }),
    description: Vts.optional(Vts.string({ description: 'Description, text template' })),
    form: Vts.optional(SchemaFormSpec),
    outcomes: Vts.optional(Vts.array(SchemaTaskOutcome)),
    assignees: Vts.optional(SchemaUserTaskAssignees),
    due: Vts.optional(SchemaUserTaskDue),
    priority: Vts.optional(Vts.enum(TaskPriority)),
    resultKey: Vts.optional(Vts.string({ description: 'Param key of the submission, default task' })),
    claim: Vts.optional(Vts.boolean({ description: 'Claim required with several candidates, default true' })),
}, {
    description: 'Config of a user task (approval, form, info, confirm)',
});
//# sourceMappingURL=Basic.js.map