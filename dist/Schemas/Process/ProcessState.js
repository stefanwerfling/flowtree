import { SchemaCompiler, Vts } from 'vts';
import { SchemaTaskInfo } from './Task.js';
import { SchemaRecordUnknown } from '../Workflow/Common.js';
export var ProcessStatus;
(function (ProcessStatus) {
    ProcessStatus["new"] = "new";
    ProcessStatus["running"] = "running";
    ProcessStatus["waiting"] = "waiting";
    ProcessStatus["ended"] = "ended";
    ProcessStatus["failed"] = "failed";
    ProcessStatus["aborted"] = "aborted";
})(ProcessStatus || (ProcessStatus = {}));
export var TokenStatus;
(function (TokenStatus) {
    TokenStatus["ready"] = "ready";
    TokenStatus["stopped"] = "stopped";
})(TokenStatus || (TokenStatus = {}));
export var StopReason;
(function (StopReason) {
    StopReason["error"] = "error";
    StopReason["breakpoint"] = "breakpoint";
    StopReason["wait"] = "wait";
    StopReason["remote"] = "remote";
    StopReason["guard"] = "guard";
    StopReason["missing-port"] = "missing-port";
    StopReason["node-missing"] = "node-missing";
    StopReason["aborted"] = "aborted";
})(StopReason || (StopReason = {}));
export const SchemaScopeFrame = Vts.object({
    split: Vts.string({ description: 'Id of the split (token id + step)' }),
    index: Vts.number({ description: 'Index of the token in the split' }),
    count: Vts.or([Vts.number(), Vts.null()], { description: 'Count of tokens of the split, null = unknown' }),
}, {
    description: 'Split lineage frame of a token',
});
export const SchemaStopError = Vts.object({
    name: Vts.string({ description: 'Error name' }),
    message: Vts.string({ description: 'Error message' }),
    stack: Vts.optional(Vts.string({ description: 'Stack' })),
    code: Vts.optional(Vts.or([Vts.string(), Vts.number()], { description: 'Error code' })),
}, {
    description: 'Serialized error of a stopped token',
});
export const SchemaTokenStop = Vts.object({
    reason: Vts.enum(StopReason),
    at: Vts.number({ description: 'Unix ms' }),
    message: Vts.optional(Vts.string({ description: 'Message' })),
    error: Vts.optional(SchemaStopError),
}, {
    description: 'Stop of a token',
});
export const SchemaTokenWait = Vts.object({
    until: Vts.or([Vts.number(), Vts.null()], { description: 'Unix ms, the token is ready again after it' }),
    event: Vts.or([Vts.string(), Vts.null()], { description: 'Event name for resume()' }),
    port: Vts.or([Vts.string(), Vts.null()], { description: 'Output port taken on resume, null = run the entry again (retry)' }),
    timeoutPort: Vts.or([Vts.string(), Vts.null()], { description: 'Output port taken when until passed while waiting for an event, null = port' }),
    task: Vts.optional(SchemaTaskInfo),
}, {
    description: 'Wait condition of a stopped token',
});
export const SchemaTokenRemote = Vts.object({
    node: Vts.string({ description: 'Executing node id' }),
    request: Vts.string({ description: 'Request id' }),
    result: Vts.optional(Vts.unknown()),
    deadline: Vts.optional(Vts.number({ description: 'Unix ms: no result until then -> the step fails with REMOTE_TIMEOUT (retry / error port)' })),
}, {
    description: 'Remote execution of a token',
});
export const SchemaToken = Vts.object({
    id: Vts.string({ description: 'Token id' }),
    entry: Vts.string({ description: 'Entry id (never an index)' }),
    port: Vts.string({ description: 'Input port it arrived on' }),
    params: SchemaRecordUnknown,
    status: Vts.enum(TokenStatus),
    scope: Vts.array(SchemaScopeFrame),
    attempt: Vts.number({ description: 'Retries of the current entry' }),
    stop: Vts.or([SchemaTokenStop, Vts.null()], { description: 'Stop, null while ready' }),
    wait: Vts.or([SchemaTokenWait, Vts.null()], { description: 'Wait condition' }),
    breakpointPassed: Vts.boolean({ description: 'Breakpoint before of the current entry already passed' }),
    remote: Vts.or([SchemaTokenRemote, Vts.null()], { description: 'Remote execution' }),
}, {
    description: 'Position of a branch of a process',
});
export const SchemaJoinArrival = Vts.object({
    token: Vts.string({ description: 'Token id' }),
    index: Vts.number({ description: 'Index in the split' }),
    params: SchemaRecordUnknown,
}, {
    description: 'Token that arrived at a join',
});
export const SchemaJoinState = Vts.object({
    entry: Vts.string({ description: 'Join entry id' }),
    split: Vts.string({ description: 'Split id (innermost scope frame)' }),
    count: Vts.or([Vts.number(), Vts.null()], { description: 'Expected tokens, null = unknown' }),
    scope: Vts.array(SchemaScopeFrame),
    arrived: Vts.array(SchemaJoinArrival),
    received: Vts.number({ description: 'Count of tokens received' }),
    done: Vts.boolean({ description: 'Join already emitted, later arrivals are absorbed' }),
    deadline: Vts.or([Vts.number(), Vts.null()], { description: 'Unix ms of the join timeout' }),
}, {
    description: 'State of a join entry for one split',
});
export const SchemaRecordJoinState = Vts.object2(Vts.string(), SchemaJoinState);
export const SchemaProcessStats = Vts.object({
    steps: Vts.number({ description: 'Steps of the current/last run' }),
    stepsTotal: Vts.number({ description: 'Steps over all runs' }),
    runTime: Vts.number({ description: 'Ms of the current/last run' }),
    workTime: Vts.number({ description: 'Ms over all runs' }),
    began: Vts.or([Vts.number(), Vts.null()], { description: 'Unix ms of the first run' }),
    ended: Vts.or([Vts.number(), Vts.null()], { description: 'Unix ms of the end' }),
}, {
    description: 'Statistics of a process',
});
export const SchemaTraceRecord = Vts.object({
    at: Vts.number({ description: 'Unix ms' }),
    token: Vts.string({ description: 'Token id' }),
    entry: Vts.string({ description: 'Entry id' }),
    type: Vts.string({ description: 'Entry type' }),
    kind: Vts.string({ description: 'emit, wait, end, jump, join, error, stop, cancel' }),
    ports: Vts.optional(Vts.array(Vts.string({ description: 'Emitted ports' }))),
    ms: Vts.number({ description: 'Duration' }),
    message: Vts.optional(Vts.string({ description: 'Message' })),
    params: Vts.optional(SchemaRecordUnknown),
    output: Vts.optional(SchemaRecordUnknown),
}, {
    description: 'One step in the trace',
});
export const SchemaProcessState = SchemaCompiler.prepare(Vts.object({
    format: Vts.number({ description: 'Always 2' }),
    id: Vts.string({ description: 'Process id' }),
    revision: Vts.number({ description: 'Optimistic concurrency in the store' }),
    workflow: Vts.string({ description: 'Workflow id' }),
    version: Vts.number({ description: 'Definition version the process runs on' }),
    hash: Vts.string({ description: 'Hash of that version' }),
    autoAdopt: Vts.boolean({ description: 'Follow new versions automatically' }),
    status: Vts.enum(ProcessStatus),
    parentId: Vts.or([Vts.string(), Vts.null()], { description: 'Parent process' }),
    rootId: Vts.or([Vts.string(), Vts.null()], { description: 'Root process' }),
    owner: Vts.or([Vts.string(), Vts.null()], { description: 'Owner node' }),
    tenant: Vts.or([Vts.string(), Vts.null()], { description: 'Tenant' }),
    triggerSource: Vts.or([Vts.string(), Vts.null()], { description: 'Trigger source' }),
    meta: SchemaRecordUnknown,
    global: SchemaRecordUnknown,
    tokens: Vts.array(SchemaToken),
    joins: SchemaRecordJoinState,
    stats: SchemaProcessStats,
    result: Vts.or([SchemaRecordUnknown, Vts.null()], { description: 'Params of the End reached' }),
    outcome: Vts.optional(Vts.string({ description: 'Outcome of the End reached (EndConfig.outcome)' })),
    wakeAt: Vts.or([Vts.number(), Vts.null()], { description: 'Unix ms when a waiting token or join gets due, for the scheduler' }),
    trace: Vts.optional(Vts.array(SchemaTraceRecord)),
}, {
    description: 'Persistable state of a process (format 2)',
}), { arrays: 'index' });
//# sourceMappingURL=ProcessState.js.map