import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaFormSpec} from '../Workflow/Form.js';
import {SchemaRecordUnknown} from '../Workflow/Common.js';

/**
 * Enum TaskPriority
 */
export enum TaskPriority {
    'low' = 'low',
    'normal' = 'normal',
    'high' = 'high',
}

/**
 * Schema of TaskOutcome
 * Outcome of a task (an output port of the entry)
 */
export const SchemaTaskOutcome = Vts.object({
    id: Vts.string({description: 'Port name (lower case)'}),
    label: Vts.string({description: 'Button label'}),
    style: Vts.optional(Vts.string({description: 'primary, success, danger, secondary'})),
    validate: Vts.optional(Vts.boolean({description: 'Check required fields, default true (false e.g. for reject)'})),
}, {
    description: 'Outcome of a task (an output port of the entry)',
});

/**
 * Type of schema TaskOutcome
 */
export type TaskOutcome = ExtractSchemaResultType<typeof SchemaTaskOutcome>;

/**
 * Schema of TaskAssignees
 * Candidates of a task (resolved)
 */
export const SchemaTaskAssignees = Vts.object({
    users: Vts.array(Vts.string({description: 'User names'})),
    groups: Vts.array(Vts.string({description: 'Group names'})),
    roles: Vts.array(Vts.string({description: 'Role names'})),
}, {
    description: 'Candidates of a task (resolved)',
});

/**
 * Type of schema TaskAssignees
 */
export type TaskAssignees = ExtractSchemaResultType<typeof SchemaTaskAssignees>;

/**
 * Schema of TaskFieldError
 * Validation error of a submitted field
 */
export const SchemaTaskFieldError = Vts.object({
    key: Vts.string({description: 'Field key, empty for the whole submission'}),
    message: Vts.string({description: 'Message'}),
}, {
    description: 'Validation error of a submitted field',
});

/**
 * Type of schema TaskFieldError
 */
export type TaskFieldError = ExtractSchemaResultType<typeof SchemaTaskFieldError>;

/**
 * Schema of TaskInfo
 * Task of a waiting token: everything a task UI shows (rendered by the entry)
 */
export const SchemaTaskInfo = Vts.object({
    title: Vts.string({description: 'Title'}),
    description: Vts.optional(Vts.string({description: 'Description (plain text)'})),
    form: Vts.optional(SchemaFormSpec),
    outcomes: Vts.array(SchemaTaskOutcome),
    assignees: SchemaTaskAssignees,
    due: Vts.or([Vts.number(), Vts.null()], {description: 'Unix ms, null = no due time'}),
    priority: Vts.enum(TaskPriority),
    claim: Vts.boolean({description: 'A candidate must claim the task before submitting when there are several candidates'}),
    errors: Vts.optional(Vts.array(SchemaTaskFieldError)),
    created: Vts.number({description: 'Unix ms'}),
}, {
    description: 'Task of a waiting token: everything a task UI shows (rendered by the entry)',
});

/**
 * Type of schema TaskInfo
 */
export type TaskInfo = ExtractSchemaResultType<typeof SchemaTaskInfo>;

/**
 * Schema of TaskSubmission
 * Submission of a task, put into the params under resultKey
 */
export const SchemaTaskSubmission = Vts.object({
    outcome: Vts.string({description: 'Chosen outcome'}),
    values: SchemaRecordUnknown,
    by: Vts.or([Vts.string(), Vts.null()], {description: 'User id (set by the server)'}),
    at: Vts.number({description: 'Unix ms'}),
}, {
    description: 'Submission of a task, put into the params under resultKey',
});

/**
 * Type of schema TaskSubmission
 */
export type TaskSubmission = ExtractSchemaResultType<typeof SchemaTaskSubmission>;