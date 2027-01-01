import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaFormSpec} from '../Workflow/Form.js';
import {SchemaRecordUnknown, SchemaRecordString} from '../Workflow/Common.js';
import {SchemaTaskOutcome, TaskPriority} from '../Process/Task.js';

/**
 * Enum ConditionOperator
 */
export enum ConditionOperator {
    'eq' = 'eq',
    'ne' = 'ne',
    'gt' = 'gt',
    'gte' = 'gte',
    'lt' = 'lt',
    'lte' = 'lte',
    'exists' = 'exists',
    'empty' = 'empty',
    'in' = 'in',
    'contains' = 'contains',
    'regex' = 'regex',
}

/**
 * Enum JoinMode
 */
export enum JoinMode {
    'all' = 'all',
    'any' = 'any',
    'count' = 'count',
}

/**
 * Enum JoinMerge
 */
export enum JoinMerge {
    'array' = 'array',
    'object' = 'object',
    'first' = 'first',
}

/**
 * Enum JoinRest
 */
export enum JoinRest {
    'cancel' = 'cancel',
    'continue' = 'continue',
}

/**
 * Enum ConditionMatch
 */
export enum ConditionMatch {
    'all' = 'all',
    'any' = 'any',
}

/**
 * Schema of StartConfig
 * Config of Start (optional start form for people starting the workflow)
 */
export const SchemaStartConfig = Vts.object({
    form: Vts.optional(SchemaFormSpec),
    description: Vts.optional(Vts.string({description: 'Text shown above the start form, plain text'})),
}, {
    description: 'Config of Start (optional start form for people starting the workflow)',
});

/**
 * Type of schema StartConfig
 */
export type StartConfig = ExtractSchemaResultType<typeof SchemaStartConfig>;

/**
 * Schema of EndConfig
 * Config of End
 */
export const SchemaEndConfig = Vts.object({
    terminate: Vts.optional(Vts.boolean({description: 'End the whole process (cancel the other tokens)'})),
    outcome: Vts.optional(Vts.string({description: 'Name of the outcome when the process ends here (a port of a calling SubWorkflow)'})),
}, {
    description: 'Config of End',
});

/**
 * Type of schema EndConfig
 */
export type EndConfig = ExtractSchemaResultType<typeof SchemaEndConfig>;

/**
 * Schema of ConditionLeaf
 * Rule inside a rule group: param, operator, value or valueFrom
 */
export const SchemaConditionLeaf = Vts.object({
    field: Vts.string({description: 'Param path'}),
    op: Vts.enum(ConditionOperator),
    value: Vts.optional(Vts.unknown()),
    valueFrom: Vts.optional(Vts.string({description: 'Param path of the value to compare with (instead of value)'})),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Compare strings case-insensitive'})),
}, {
    description: 'Rule inside a rule group: param, operator, value or valueFrom',
});

/**
 * Type of schema ConditionLeaf
 */
export type ConditionLeaf = ExtractSchemaResultType<typeof SchemaConditionLeaf>;

/**
 * Schema of ConditionRule
 * Rule of a Condition: a comparison (field, op) or a group (match, rules)
 */
export const SchemaConditionRule = Vts.object({
    field: Vts.optional(Vts.string({description: 'Param path'})),
    op: Vts.optional(Vts.enum(ConditionOperator)),
    value: Vts.optional(Vts.unknown()),
    valueFrom: Vts.optional(Vts.string({description: 'Param path of the value to compare with (instead of value)'})),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Compare strings case-insensitive'})),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.optional(Vts.array(SchemaConditionLeaf)),
}, {
    description: 'Rule of a Condition: a comparison (field, op) or a group (match, rules)',
});

/**
 * Type of schema ConditionRule
 */
export type ConditionRule = ExtractSchemaResultType<typeof SchemaConditionRule>;

/**
 * Schema of ConditionConfig
 * Config of Condition: ports true / false. Either one comparison (field, op) or rules (match all / any, one level of groups)
 */
export const SchemaConditionConfig = Vts.object({
    field: Vts.optional(Vts.string({description: 'Param path, e.g. order.total'})),
    op: Vts.optional(Vts.enum(ConditionOperator)),
    value: Vts.optional(Vts.unknown()),
    valueFrom: Vts.optional(Vts.string({description: 'Param path of the value to compare with (instead of value)'})),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Compare strings case-insensitive'})),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.optional(Vts.array(SchemaConditionRule)),
}, {
    description: 'Config of Condition: ports true / false. Either one comparison (field, op) or rules (match all / any, one level of groups)',
});

/**
 * Type of schema ConditionConfig
 */
export type ConditionConfig = ExtractSchemaResultType<typeof SchemaConditionConfig>;

/**
 * Schema of SwitchCase
 * Case of a Switch: the field compared with op (default equal) and value / valueFrom, or own rules (match, rules)
 */
export const SchemaSwitchCase = Vts.object({
    port: Vts.string({description: 'Output port'}),
    value: Vts.optional(Vts.unknown()),
    op: Vts.optional(Vts.enum(ConditionOperator)),
    valueFrom: Vts.optional(Vts.string({description: 'Param path of the value to compare with (instead of value)'})),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.optional(Vts.array(SchemaConditionRule)),
}, {
    description: 'Case of a Switch: the field compared with op (default equal) and value / valueFrom, or own rules (match, rules)',
});

/**
 * Type of schema SwitchCase
 */
export type SwitchCase = ExtractSchemaResultType<typeof SchemaSwitchCase>;

/**
 * Schema of SwitchConfig
 * Config of Switch: one port per case + default, the first matching case wins
 */
export const SchemaSwitchConfig = Vts.object({
    field: Vts.optional(Vts.string({description: 'Param path compared by the cases without own rules'})),
    cases: Vts.array(SchemaSwitchCase),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Compare strings case-insensitive'})),
}, {
    description: 'Config of Switch: one port per case + default, the first matching case wins',
});

/**
 * Type of schema SwitchConfig
 */
export type SwitchConfig = ExtractSchemaResultType<typeof SchemaSwitchConfig>;

/**
 * Schema of SetConfig
 * Config of Set: params mapping (paths, no code)
 */
export const SchemaSetConfig = Vts.object({
    values: Vts.optional(SchemaRecordUnknown),
    copy: Vts.optional(SchemaRecordString),
    remove: Vts.optional(Vts.array(Vts.string({description: 'Paths to remove'}))),
    keepOnly: Vts.optional(Vts.array(Vts.string({description: 'Keep only these top-level keys (applied first)'}))),
}, {
    description: 'Config of Set: params mapping (paths, no code)',
});

/**
 * Type of schema SetConfig
 */
export type SetConfig = ExtractSchemaResultType<typeof SchemaSetConfig>;

/**
 * Schema of SplitConfig
 * Config of Split: one token per array element (port item, empty array: port empty)
 */
export const SchemaSplitConfig = Vts.object({
    field: Vts.string({description: 'Param path of the array'}),
    as: Vts.optional(Vts.string({description: 'Param name of the element, default item'})),
    batchSize: Vts.optional(Vts.number({description: 'Elements per token (integer >= 1), default 1'})),
}, {
    description: 'Config of Split: one token per array element (port item, empty array: port empty)',
});

/**
 * Type of schema SplitConfig
 */
export type SplitConfig = ExtractSchemaResultType<typeof SchemaSplitConfig>;

/**
 * Schema of JoinConfig
 * Config of Join: collects the tokens of a split (ports action, timeout)
 */
export const SchemaJoinConfig = Vts.object({
    mode: Vts.optional(Vts.enum(JoinMode)),
    count: Vts.optional(Vts.number({description: 'Tokens for mode count'})),
    merge: Vts.optional(Vts.enum(JoinMerge)),
    key: Vts.optional(Vts.string({description: 'Param name for merge array, default items'})),
    timeout: Vts.optional(Vts.number({description: 'Ms after the first arrival, then emit what arrived on port timeout'})),
    rest: Vts.optional(Vts.enum(JoinRest)),
}, {
    description: 'Config of Join: collects the tokens of a split (ports action, timeout)',
});

/**
 * Type of schema JoinConfig
 */
export type JoinConfig = ExtractSchemaResultType<typeof SchemaJoinConfig>;

/**
 * Schema of AggregateConfig
 * Config of Aggregate: collects one field of all tokens of a split
 */
export const SchemaAggregateConfig = Vts.object({
    field: Vts.string({description: 'Param path to collect'}),
    as: Vts.optional(Vts.string({description: 'Param name of the list, default the field name'})),
}, {
    description: 'Config of Aggregate: collects one field of all tokens of a split',
});

/**
 * Type of schema AggregateConfig
 */
export type AggregateConfig = ExtractSchemaResultType<typeof SchemaAggregateConfig>;

/**
 * Schema of WaitConfig
 * Config of Wait (port action, timeout when waiting for an event)
 */
export const SchemaWaitConfig = Vts.object({
    seconds: Vts.optional(Vts.number({description: 'Wait seconds'})),
    until: Vts.optional(Vts.number({description: 'Wait until Unix ms'})),
    event: Vts.optional(Vts.string({description: 'Wait for an event (resume)'})),
    timeout: Vts.optional(Vts.number({description: 'Seconds to wait for the event, then port timeout'})),
}, {
    description: 'Config of Wait (port action, timeout when waiting for an event)',
});

/**
 * Type of schema WaitConfig
 */
export type WaitConfig = ExtractSchemaResultType<typeof SchemaWaitConfig>;

/**
 * Schema of SubWorkflowConfig
 * Config of SubWorkflow: runs a workflow as child process (port action, one port per outcome)
 */
export const SchemaSubWorkflowConfig = Vts.object({
    workflow: Vts.string({description: 'Workflow id'}),
    version: Vts.optional(Vts.number({description: 'Version, default the latest'})),
    start: Vts.optional(Vts.string({description: 'Start entry id, default the first start'})),
    as: Vts.optional(Vts.string({description: 'Param name for the child result, default merged into the params'})),
    outcomes: Vts.optional(Vts.array(Vts.string({description: 'Outcomes of the child (End names) as own ports, default only action'}))),
}, {
    description: 'Config of SubWorkflow: runs a workflow as child process (port action, one port per outcome)',
});

/**
 * Type of schema SubWorkflowConfig
 */
export type SubWorkflowConfig = ExtractSchemaResultType<typeof SchemaSubWorkflowConfig>;

/**
 * Schema of UserTaskAssignees
 * Candidates of a user task
 */
export const SchemaUserTaskAssignees = Vts.object({
    users: Vts.optional(Vts.array(Vts.string({description: 'User names'}))),
    groups: Vts.optional(Vts.array(Vts.string({description: 'Group names'}))),
    roles: Vts.optional(Vts.array(Vts.string({description: 'Role names'}))),
    expression: Vts.optional(Vts.string({description: 'Text template giving user names (comma separated), e.g. {{params.manager}}'})),
}, {
    description: 'Candidates of a user task',
});

/**
 * Type of schema UserTaskAssignees
 */
export type UserTaskAssignees = ExtractSchemaResultType<typeof SchemaUserTaskAssignees>;

/**
 * Schema of UserTaskDue
 * Due time of a user task (one of)
 */
export const SchemaUserTaskDue = Vts.object({
    seconds: Vts.optional(Vts.number({description: 'Seconds after the task was created'})),
    until: Vts.optional(Vts.number({description: 'Unix ms'})),
    param: Vts.optional(Vts.string({description: 'Param path with Unix ms or an ISO date'})),
}, {
    description: 'Due time of a user task (one of)',
});

/**
 * Type of schema UserTaskDue
 */
export type UserTaskDue = ExtractSchemaResultType<typeof SchemaUserTaskDue>;

/**
 * Schema of UserTaskConfig
 * Config of a user task (approval, form, info, confirm)
 */
export const SchemaUserTaskConfig = Vts.object({
    title: Vts.string({description: 'Title, text template'}),
    description: Vts.optional(Vts.string({description: 'Description, text template'})),
    form: Vts.optional(SchemaFormSpec),
    outcomes: Vts.optional(Vts.array(SchemaTaskOutcome)),
    assignees: Vts.optional(SchemaUserTaskAssignees),
    due: Vts.optional(SchemaUserTaskDue),
    priority: Vts.optional(Vts.enum(TaskPriority)),
    resultKey: Vts.optional(Vts.string({description: 'Param key of the submission, default task'})),
    claim: Vts.optional(Vts.boolean({description: 'Claim required with several candidates, default true'})),
}, {
    description: 'Config of a user task (approval, form, info, confirm)',
});

/**
 * Type of schema UserTaskConfig
 */
export type UserTaskConfig = ExtractSchemaResultType<typeof SchemaUserTaskConfig>;