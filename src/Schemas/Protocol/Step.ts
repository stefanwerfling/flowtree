import {ExtractSchemaResultType, SchemaCompiler, Vts} from 'vts';
import {SchemaRecordUnknown} from '../Workflow/Common.js';
import {SchemaTaskInfo} from '../Process/Task.js';

/**
 * Enum StepKind
 */
export enum StepKind {
    'emit' = 'emit',
    'wait' = 'wait',
    'end' = 'end',
    'jump' = 'jump',
}

/**
 * Schema of EmitOutput
 * One output of a step
 */
export const SchemaEmitOutput = Vts.object({
    port: Vts.string({description: 'Output port'}),
    params: Vts.optional(SchemaRecordUnknown),
}, {
    description: 'One output of a step',
});

/**
 * Type of schema EmitOutput
 */
export type EmitOutput = ExtractSchemaResultType<typeof SchemaEmitOutput>;

/**
 * Schema of WaitSpec
 * Wait of a step
 */
export const SchemaWaitSpec = Vts.object({
    params: Vts.optional(SchemaRecordUnknown),
    until: Vts.optional(Vts.number({description: 'Unix ms'})),
    event: Vts.optional(Vts.string({description: 'Event name'})),
    port: Vts.optional(Vts.string({description: 'Port when the wait ends, default action'})),
    timeoutPort: Vts.optional(Vts.string({description: 'Port when until passed while waiting for the event'})),
    rerun: Vts.optional(Vts.boolean({description: 'Run the entry again when the wait ends (instead of a port)'})),
    task: Vts.optional(SchemaTaskInfo),
}, {
    description: 'Wait of a step',
});

/**
 * Type of schema WaitSpec
 */
export type WaitSpec = ExtractSchemaResultType<typeof SchemaWaitSpec>;

/**
 * Schema of StepResultData
 * Serialized StepResult
 */
export const SchemaStepResultData = SchemaCompiler.prepare(Vts.object({
    kind: Vts.enum(StepKind),
    outputs: Vts.optional(Vts.array(SchemaEmitOutput)),
    split: Vts.optional(Vts.boolean({description: 'emit: open a split scope'})),
    message: Vts.optional(Vts.string({description: 'emit: note for the run trace (e.g. console output)'})),
    wait: Vts.optional(SchemaWaitSpec),
    params: Vts.optional(SchemaRecordUnknown),
    terminate: Vts.optional(Vts.boolean({description: 'end: terminate the process'})),
    outcome: Vts.optional(Vts.string({description: 'end: outcome of the process'})),
    entry: Vts.optional(Vts.string({description: 'jump: target entry id'})),
}, {
    description: 'Serialized StepResult',
}), {arrays: 'index'});

/**
 * Type of schema StepResultData
 */
export type StepResultData = ExtractSchemaResultType<typeof SchemaStepResultData>;