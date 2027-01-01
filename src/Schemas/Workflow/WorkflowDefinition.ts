import {ExtractSchemaResultType, SchemaCompiler, Vts} from 'vts';
import {SchemaEntryDefinition} from './EntryDefinition.js';
import {SchemaEdgeDefinition} from './EdgeDefinition.js';
import {SchemaRecordUnknown} from './Common.js';

/**
 * Enum TraceMode
 */
export enum TraceMode {
    'off' = 'off',
    'steps' = 'steps',
    'params' = 'params',
}

/**
 * Schema of WorkflowLimits
 * Limits of a workflow, runtime defaults apply for missing values
 */
export const SchemaWorkflowLimits = Vts.object({
    maxSteps: Vts.optional(Vts.number({description: 'Steps per run'})),
    maxRunTime: Vts.optional(Vts.number({description: 'Milliseconds per run'})),
    maxTokens: Vts.optional(Vts.number({description: 'Tokens per process'})),
    deadline: Vts.optional(Vts.or([Vts.number(), Vts.null()], {description: 'Unix ms per process'})),
}, {
    description: 'Limits of a workflow, runtime defaults apply for missing values',
});

/**
 * Type of schema WorkflowLimits
 */
export type WorkflowLimits = ExtractSchemaResultType<typeof SchemaWorkflowLimits>;

/**
 * Schema of WorkflowRetention
 * How long the host keeps ended processes of a workflow (days, 0 = forever); missing values: the host default
 */
export const SchemaWorkflowRetention = Vts.object({
    days: Vts.optional(Vts.number({description: 'Days an ended or aborted process is kept'})),
    failedDays: Vts.optional(Vts.number({description: 'Days a failed process is kept'})),
}, {
    description: 'How long the host keeps ended processes of a workflow (days, 0 = forever); missing values: the host default',
});

/**
 * Type of schema WorkflowRetention
 */
export type WorkflowRetention = ExtractSchemaResultType<typeof SchemaWorkflowRetention>;

/**
 * Schema of WorkflowSettings
 * Settings of a workflow
 */
export const SchemaWorkflowSettings = Vts.object({
    autoAdopt: Vts.optional(Vts.boolean({description: 'Processes follow new versions automatically, default false'})),
    limits: Vts.optional(SchemaWorkflowLimits),
    errorWorkflow: Vts.optional(Vts.string({description: 'Workflow started when a process fails'})),
    trace: Vts.optional(Vts.enum(TraceMode)),
    retention: Vts.optional(SchemaWorkflowRetention),
}, {
    description: 'Settings of a workflow',
});

/**
 * Type of schema WorkflowSettings
 */
export type WorkflowSettings = ExtractSchemaResultType<typeof SchemaWorkflowSettings>;

/**
 * Schema of WorkflowDefinition
 * Workflow definition, format 2
 */
export const SchemaWorkflowDefinition = SchemaCompiler.prepare(Vts.object({
    format: Vts.number({description: 'Always 2'}),
    id: Vts.string({description: 'Stable workflow id'}),
    version: Vts.number({description: 'Increased on every save (integer >= 1)'}),
    name: Vts.string({description: 'Name'}),
    description: Vts.optional(Vts.string({description: 'Description'})),
    tenant: Vts.optional(Vts.string({description: 'Tenant id, enforced by flowtree-node'})),
    settings: Vts.optional(SchemaWorkflowSettings),
    entries: Vts.array(SchemaEntryDefinition),
    edges: Vts.array(SchemaEdgeDefinition),
    meta: Vts.optional(SchemaRecordUnknown),
}, {
    description: 'Workflow definition, format 2',
}), {arrays: 'index'});

/**
 * Type of schema WorkflowDefinition
 */
export type WorkflowDefinition = ExtractSchemaResultType<typeof SchemaWorkflowDefinition>;