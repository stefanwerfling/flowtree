import { type EntryDefinition, type WorkflowDefinition } from '../Schemas/index.js';
import type { CompiledWorkflow, CompileIssue } from './CompiledWorkflow.js';
import type { CompileScope } from './EntryHandler.js';
import type { CapabilityIndex } from '../Spi/ExecutionRouter.js';
import type { AnyEntryHandler, EntryHandlerRegistry } from './EntryHandlerRegistry.js';
export type CompileResult = {
    ok: true;
    workflow: CompiledWorkflow;
    warnings: CompileIssue[];
    migrations: CompileMigration[];
} | {
    ok: false;
    errors: CompileIssue[];
    warnings: CompileIssue[];
};
export type CompileOptions = {
    capabilities?: CapabilityIndex;
};
export type CompileMigration = {
    entry: string;
    fromVersion: number;
    toVersion: number;
};
type Prepared = {
    def: EntryDefinition;
    handler: AnyEntryHandler | null;
    config: unknown;
    outputs: Set<string>;
    inputs: string[];
};
export declare class WorkflowCompiler {
    static compile(data: unknown, handlers: EntryHandlerRegistry, options?: CompileOptions): CompileResult;
    static assert(data: unknown, handlers: EntryHandlerRegistry, options?: CompileOptions): CompiledWorkflow;
    static hash(def: WorkflowDefinition): string;
    protected static _anchors(def: WorkflowDefinition, handlers: EntryHandlerRegistry, errors: CompileIssue[]): Map<string, string>;
    protected static _prepare(def: WorkflowDefinition, entry: EntryDefinition, path: string, handlers: EntryHandlerRegistry, errors: CompileIssue[], migrations: CompileMigration[], warnings: CompileIssue[], options: CompileOptions, scope: CompileScope): Prepared | null;
    protected static _splitBefore(def: WorkflowDefinition, prepared: (Prepared | null)[], index: Map<string, number>, entryId: string): boolean;
    protected static _trace(def: WorkflowDefinition): CompiledWorkflow['trace'];
    protected static _limits(def: WorkflowDefinition): CompiledWorkflow['limits'];
}
export {};
