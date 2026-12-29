import {ExtractSchemaResultType, Vts} from 'vts';

/**
 * Schema of EdgeFrom
 * Source of an edge
 */
export const SchemaEdgeFrom = Vts.object({
    entry: Vts.string({description: 'Entry id'}),
    port: Vts.string({description: 'Output port name'}),
}, {
    description: 'Source of an edge',
});

/**
 * Type of schema EdgeFrom
 */
export type EdgeFrom = ExtractSchemaResultType<typeof SchemaEdgeFrom>;

/**
 * Schema of EdgeTo
 * Target of an edge inside the workflow
 */
export const SchemaEdgeTo = Vts.object({
    entry: Vts.string({description: 'Entry id'}),
    port: Vts.optional(Vts.string({description: 'Input port, default in'})),
}, {
    description: 'Target of an edge inside the workflow',
});

/**
 * Type of schema EdgeTo
 */
export type EdgeTo = ExtractSchemaResultType<typeof SchemaEdgeTo>;

/**
 * Schema of EdgeTarget
 * Target of an edge outside the workflow (format 1: Connector)
 */
export const SchemaEdgeTarget = Vts.object({
    entry: Vts.string({description: 'Entry id'}),
    workflow: Vts.optional(Vts.string({description: 'Workflow id if known'})),
}, {
    description: 'Target of an edge outside the workflow (format 1: Connector)',
});

/**
 * Type of schema EdgeTarget
 */
export type EdgeTarget = ExtractSchemaResultType<typeof SchemaEdgeTarget>;

/**
 * Schema of EdgeDefinition
 * Edge from an output port to an entry; exactly one of to and target
 */
export const SchemaEdgeDefinition = Vts.object({
    from: SchemaEdgeFrom,
    to: Vts.optional(SchemaEdgeTo),
    target: Vts.optional(SchemaEdgeTarget),
}, {
    description: 'Edge from an output port to an entry; exactly one of to and target',
});

/**
 * Type of schema EdgeDefinition
 */
export type EdgeDefinition = ExtractSchemaResultType<typeof SchemaEdgeDefinition>;