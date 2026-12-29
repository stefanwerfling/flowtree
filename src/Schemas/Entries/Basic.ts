import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordUnknown, SchemaRecordString} from '../Workflow/Common.js';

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
 * Schema of EndConfig
 * Config of End
 */
export const SchemaEndConfig = Vts.object({
    terminate: Vts.optional(Vts.boolean({description: 'End the whole process (cancel the other tokens)'})),
}, {
    description: 'Config of End',
});

/**
 * Type of schema EndConfig
 */
export type EndConfig = ExtractSchemaResultType<typeof SchemaEndConfig>;

/**
 * Schema of ConditionConfig
 * Config of Condition: ports true / false
 */
export const SchemaConditionConfig = Vts.object({
    field: Vts.string({description: 'Param path, e.g. order.total'}),
    op: Vts.enum(ConditionOperator),
    value: Vts.optional(Vts.unknown()),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Compare strings case-insensitive'})),
}, {
    description: 'Config of Condition: ports true / false',
});

/**
 * Type of schema ConditionConfig
 */
export type ConditionConfig = ExtractSchemaResultType<typeof SchemaConditionConfig>;

/**
 * Schema of SwitchCase
 * Case of a Switch
 */
export const SchemaSwitchCase = Vts.object({
    port: Vts.string({description: 'Output port'}),
    value: Vts.unknown(),
}, {
    description: 'Case of a Switch',
});

/**
 * Type of schema SwitchCase
 */
export type SwitchCase = ExtractSchemaResultType<typeof SchemaSwitchCase>;

/**
 * Schema of SwitchConfig
 * Config of Switch: one port per case + default
 */
export const SchemaSwitchConfig = Vts.object({
    field: Vts.string({description: 'Param path'}),
    cases: Vts.array(SchemaSwitchCase),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Compare strings case-insensitive'})),
}, {
    description: 'Config of Switch: one port per case + default',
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
 * Config of SubWorkflow: runs a workflow as child process (ports action, error)
 */
export const SchemaSubWorkflowConfig = Vts.object({
    workflow: Vts.string({description: 'Workflow id'}),
    version: Vts.optional(Vts.number({description: 'Version, default the latest'})),
    start: Vts.optional(Vts.string({description: 'Start entry id, default the first start'})),
    as: Vts.optional(Vts.string({description: 'Param name for the child result, default merged into the params'})),
}, {
    description: 'Config of SubWorkflow: runs a workflow as child process (ports action, error)',
});

/**
 * Type of schema SubWorkflowConfig
 */
export type SubWorkflowConfig = ExtractSchemaResultType<typeof SchemaSubWorkflowConfig>;