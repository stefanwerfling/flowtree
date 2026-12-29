import { Vts } from 'vts';
export const SchemaEdgeFrom = Vts.object({
    entry: Vts.string({ description: 'Entry id' }),
    port: Vts.string({ description: 'Output port name' }),
}, {
    description: 'Source of an edge',
});
export const SchemaEdgeTo = Vts.object({
    entry: Vts.string({ description: 'Entry id' }),
    port: Vts.optional(Vts.string({ description: 'Input port, default in' })),
}, {
    description: 'Target of an edge inside the workflow',
});
export const SchemaEdgeTarget = Vts.object({
    entry: Vts.string({ description: 'Entry id' }),
    workflow: Vts.optional(Vts.string({ description: 'Workflow id if known' })),
}, {
    description: 'Target of an edge outside the workflow (format 1: Connector)',
});
export const SchemaEdgeDefinition = Vts.object({
    from: SchemaEdgeFrom,
    to: Vts.optional(SchemaEdgeTo),
    target: Vts.optional(SchemaEdgeTarget),
}, {
    description: 'Edge from an output port to an entry; exactly one of to and target',
});
//# sourceMappingURL=EdgeDefinition.js.map