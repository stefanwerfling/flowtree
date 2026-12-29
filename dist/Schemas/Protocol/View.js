import { SchemaCompiler, Vts } from 'vts';
import { SchemaProcessState } from '../Process/ProcessState.js';
export const SchemaDefinitionRef = Vts.object({
    id: Vts.string({ description: 'Workflow id' }),
    version: Vts.number({ description: 'Version' }),
    hash: Vts.string({ description: 'Hash' }),
    name: Vts.string({ description: 'Name' }),
}, {
    description: 'Workflow version of a view',
});
export const SchemaProcessSnapshot = SchemaCompiler.prepare(Vts.object({
    process: SchemaProcessState,
    definition: SchemaDefinitionRef,
}, {
    description: 'Process for UI / API (secrets redacted)',
}), { arrays: 'index' });
export const SchemaWorkflowListItem = SchemaCompiler.prepare(Vts.object({
    id: Vts.string({ description: 'Workflow id' }),
    version: Vts.number({ description: 'Latest version' }),
    name: Vts.string({ description: 'Name' }),
    description: Vts.optional(Vts.string({ description: 'Description' })),
    tenant: Vts.optional(Vts.string({ description: 'Tenant' })),
    updated: Vts.optional(Vts.number({ description: 'Unix ms' })),
}, {
    description: 'Workflow in a list',
}), { arrays: 'index' });
export const SchemaCompileIssueData = Vts.object({
    path: Vts.string({ description: 'Path' }),
    message: Vts.string({ description: 'Message' }),
}, {
    description: 'Finding of the compiler',
});
export const SchemaCompileErrors = SchemaCompiler.prepare(Vts.object({
    protocol: Vts.number({ description: 'Protocol version' }),
    workflow: Vts.string({ description: 'Workflow id' }),
    errors: Vts.array(SchemaCompileIssueData),
    warnings: Vts.array(SchemaCompileIssueData),
}, {
    description: 'Compile result of a workflow that can not be loaded',
}), { arrays: 'index' });
//# sourceMappingURL=View.js.map