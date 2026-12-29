import { SchemaCompiler, Vts } from 'vts';
import { SchemaRecordCredentialRef } from '../Workflow/Credential.js';
import { SchemaRecordUnknown } from '../Workflow/Common.js';
import { SchemaStepResultData } from './Step.js';
import { SchemaStopError, ProcessStatus } from '../Process/ProcessState.js';
export const SchemaRemoteStepEntry = Vts.object({
    workflow: Vts.string({ description: 'Workflow id' }),
    id: Vts.string({ description: 'Entry id' }),
    type: Vts.string({ description: 'Entry type' }),
    typeVersion: Vts.number({ description: 'Handler version' }),
    name: Vts.or([Vts.string(), Vts.null()], { description: 'Entry name' }),
    config: Vts.unknown(),
    credentials: SchemaRecordCredentialRef,
    timeout: Vts.optional(Vts.number({ description: 'Ms per execution' })),
}, {
    description: 'Entry of a remote step',
});
export const SchemaRemoteStepRequest = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({ description: 'Protocol version' }),
    request: Vts.string({ description: 'Request id' }),
    owner: Vts.string({ description: 'Node that owns the process' }),
    process: Vts.string({ description: 'Process id' }),
    tenant: Vts.or([Vts.string(), Vts.null()], { description: 'Tenant' }),
    token: Vts.string({ description: 'Token id' }),
    port: Vts.string({ description: 'Input port of the token' }),
    attempt: Vts.number({ description: 'Retry attempt' }),
    entry: SchemaRemoteStepEntry,
    params: SchemaRecordUnknown,
    global: SchemaRecordUnknown,
    deadline: Vts.or([Vts.number(), Vts.null()], { description: 'Unix ms' }),
    trace: Vts.boolean({ description: 'Trace requested' }),
}, {
    description: 'Request to execute one step on another node',
}), { arrays: 'index' });
export const SchemaRemoteStepResult = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({ description: 'Protocol version' }),
    request: Vts.string({ description: 'Request id' }),
    process: Vts.string({ description: 'Process id' }),
    token: Vts.string({ description: 'Token id' }),
    node: Vts.string({ description: 'Executing node' }),
    result: Vts.optional(SchemaStepResultData),
    error: Vts.optional(SchemaStopError),
    ms: Vts.number({ description: 'Duration' }),
}, {
    description: 'Result of a remote step',
}), { arrays: 'index' });
export const SchemaRemoteSubprocessRequest = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({ description: 'Protocol version' }),
    request: Vts.string({ description: 'Request id' }),
    owner: Vts.string({ description: 'Owner node of the parent' }),
    parent: Vts.string({ description: 'Parent process id' }),
    tenant: Vts.or([Vts.string(), Vts.null()], { description: 'Tenant' }),
    workflow: Vts.string({ description: 'Workflow id' }),
    version: Vts.optional(Vts.number({ description: 'Version' })),
    start: Vts.optional(Vts.string({ description: 'Start entry' })),
    params: SchemaRecordUnknown,
}, {
    description: 'Request to run a sub-process on another node',
}), { arrays: 'index' });
export const SchemaRemoteSubprocessResult = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({ description: 'Protocol version' }),
    request: Vts.string({ description: 'Request id' }),
    node: Vts.string({ description: 'Executing node' }),
    process: Vts.string({ description: 'Child process id' }),
    status: Vts.enum(ProcessStatus),
    result: Vts.or([SchemaRecordUnknown, Vts.null()], { description: 'Child result' }),
    error: Vts.optional(SchemaStopError),
}, {
    description: 'Result of a remote sub-process',
}), { arrays: 'index' });
export const SchemaRemoteCancel = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({ description: 'Protocol version' }),
    request: Vts.string({ description: 'Request id' }),
    reason: Vts.optional(Vts.string({ description: 'Reason' })),
}, {
    description: 'Cancel a remote request',
}), { arrays: 'index' });
//# sourceMappingURL=Remote.js.map