import {ExtractSchemaResultType, SchemaCompiler, Vts} from 'vts';
import {SchemaRecordCredentialRef} from '../Workflow/Credential.js';
import {SchemaRecordUnknown} from '../Workflow/Common.js';
import {SchemaStepResultData} from './Step.js';
import {SchemaStopError, ProcessStatus} from '../Process/ProcessState.js';

/**
 * Schema of RemoteStepEntry
 * Entry of a remote step
 */
export const SchemaRemoteStepEntry = Vts.object({
    workflow: Vts.string({description: 'Workflow id'}),
    id: Vts.string({description: 'Entry id'}),
    type: Vts.string({description: 'Entry type'}),
    typeVersion: Vts.number({description: 'Handler version'}),
    name: Vts.or([Vts.string(), Vts.null()], {description: 'Entry name'}),
    config: Vts.unknown(),
    credentials: SchemaRecordCredentialRef,
    timeout: Vts.optional(Vts.number({description: 'Ms per execution'})),
}, {
    description: 'Entry of a remote step',
});

/**
 * Type of schema RemoteStepEntry
 */
export type RemoteStepEntry = ExtractSchemaResultType<typeof SchemaRemoteStepEntry>;

/**
 * Schema of RemoteStepRequest
 * Request to execute one step on another node
 */
export const SchemaRemoteStepRequest = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    request: Vts.string({description: 'Request id'}),
    owner: Vts.string({description: 'Node that owns the process'}),
    process: Vts.string({description: 'Process id'}),
    tenant: Vts.or([Vts.string(), Vts.null()], {description: 'Tenant'}),
    token: Vts.string({description: 'Token id'}),
    port: Vts.string({description: 'Input port of the token'}),
    attempt: Vts.number({description: 'Retry attempt'}),
    entry: SchemaRemoteStepEntry,
    params: SchemaRecordUnknown,
    global: SchemaRecordUnknown,
    deadline: Vts.or([Vts.number(), Vts.null()], {description: 'Unix ms'}),
    trace: Vts.boolean({description: 'Trace requested'}),
}, {
    description: 'Request to execute one step on another node',
}), {arrays: 'index'});

/**
 * Type of schema RemoteStepRequest
 */
export type RemoteStepRequest = ExtractSchemaResultType<typeof SchemaRemoteStepRequest>;

/**
 * Schema of RemoteStepResult
 * Result of a remote step
 */
export const SchemaRemoteStepResult = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    request: Vts.string({description: 'Request id'}),
    process: Vts.string({description: 'Process id'}),
    token: Vts.string({description: 'Token id'}),
    node: Vts.string({description: 'Executing node'}),
    result: Vts.optional(SchemaStepResultData),
    error: Vts.optional(SchemaStopError),
    ms: Vts.number({description: 'Duration'}),
}, {
    description: 'Result of a remote step',
}), {arrays: 'index'});

/**
 * Type of schema RemoteStepResult
 */
export type RemoteStepResult = ExtractSchemaResultType<typeof SchemaRemoteStepResult>;

/**
 * Schema of RemoteSubprocessRequest
 * Request to run a sub-process on another node
 */
export const SchemaRemoteSubprocessRequest = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    request: Vts.string({description: 'Request id'}),
    owner: Vts.string({description: 'Owner node of the parent'}),
    parent: Vts.string({description: 'Parent process id'}),
    tenant: Vts.or([Vts.string(), Vts.null()], {description: 'Tenant'}),
    workflow: Vts.string({description: 'Workflow id'}),
    version: Vts.optional(Vts.number({description: 'Version'})),
    start: Vts.optional(Vts.string({description: 'Start entry'})),
    params: SchemaRecordUnknown,
}, {
    description: 'Request to run a sub-process on another node',
}), {arrays: 'index'});

/**
 * Type of schema RemoteSubprocessRequest
 */
export type RemoteSubprocessRequest = ExtractSchemaResultType<typeof SchemaRemoteSubprocessRequest>;

/**
 * Schema of RemoteSubprocessResult
 * Result of a remote sub-process
 */
export const SchemaRemoteSubprocessResult = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    request: Vts.string({description: 'Request id'}),
    node: Vts.string({description: 'Executing node'}),
    process: Vts.string({description: 'Child process id'}),
    status: Vts.enum(ProcessStatus),
    result: Vts.or([SchemaRecordUnknown, Vts.null()], {description: 'Child result'}),
    error: Vts.optional(SchemaStopError),
}, {
    description: 'Result of a remote sub-process',
}), {arrays: 'index'});

/**
 * Type of schema RemoteSubprocessResult
 */
export type RemoteSubprocessResult = ExtractSchemaResultType<typeof SchemaRemoteSubprocessResult>;

/**
 * Schema of RemoteCancel
 * Cancel a remote request
 */
export const SchemaRemoteCancel = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    request: Vts.string({description: 'Request id'}),
    reason: Vts.optional(Vts.string({description: 'Reason'})),
}, {
    description: 'Cancel a remote request',
}), {arrays: 'index'});

/**
 * Type of schema RemoteCancel
 */
export type RemoteCancel = ExtractSchemaResultType<typeof SchemaRemoteCancel>;