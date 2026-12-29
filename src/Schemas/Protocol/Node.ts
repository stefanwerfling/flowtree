import {ExtractSchemaResultType, SchemaCompiler, Vts} from 'vts';
import {SchemaCredentialRef} from '../Workflow/Credential.js';
import {SchemaRecordString} from '../Workflow/Common.js';

/**
 * Schema of NodeHandlerInfo
 * Entry type a node can execute
 */
export const SchemaNodeHandlerInfo = Vts.object({
    type: Vts.string({description: 'Type name'}),
    versions: Vts.array(Vts.number({description: 'Handler versions'})),
}, {
    description: 'Entry type a node can execute',
});

/**
 * Type of schema NodeHandlerInfo
 */
export type NodeHandlerInfo = ExtractSchemaResultType<typeof SchemaNodeHandlerInfo>;

/**
 * Schema of NodeLimits
 * Limits a node announces
 */
export const SchemaNodeLimits = Vts.object({
    maxConcurrency: Vts.optional(Vts.number({description: 'Parallel steps'})),
    maxPayload: Vts.optional(Vts.number({description: 'Max request size in bytes'})),
}, {
    description: 'Limits a node announces',
});

/**
 * Type of schema NodeLimits
 */
export type NodeLimits = ExtractSchemaResultType<typeof SchemaNodeLimits>;

/**
 * Schema of NodeHello
 * Announcement of a node (on connect)
 */
export const SchemaNodeHello = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    node: Vts.string({description: 'Node id'}),
    version: Vts.string({description: 'Software version'}),
    handlers: Vts.array(SchemaNodeHandlerInfo),
    credentials: Vts.array(SchemaCredentialRef),
    labels: SchemaRecordString,
    limits: Vts.optional(SchemaNodeLimits),
    load: Vts.number({description: 'Load 0..1'}),
}, {
    description: 'Announcement of a node (on connect)',
}), {arrays: 'index'});

/**
 * Type of schema NodeHello
 */
export type NodeHello = ExtractSchemaResultType<typeof SchemaNodeHello>;

/**
 * Schema of NodeHeartbeat
 * Periodic state of a node
 */
export const SchemaNodeHeartbeat = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({description: 'Protocol version'}),
    node: Vts.string({description: 'Node id'}),
    at: Vts.number({description: 'Unix ms'}),
    load: Vts.number({description: 'Load 0..1'}),
    running: Vts.number({description: 'Running steps'}),
    draining: Vts.optional(Vts.boolean({description: 'Accepts no new steps'})),
}, {
    description: 'Periodic state of a node',
}), {arrays: 'index'});

/**
 * Type of schema NodeHeartbeat
 */
export type NodeHeartbeat = ExtractSchemaResultType<typeof SchemaNodeHeartbeat>;