import type { EntryDefinition, ParamSpec, WorkflowDefinition } from '../Schemas/index.js';
import type { AnyEntryHandler, EntryHandlerRegistry } from './EntryHandlerRegistry.js';
export type EntryParamFlow = {
    input: ParamSpec[];
    outputs: Record<string, ParamSpec[]>;
};
export type WorkflowParamsOptions = {
    start?: readonly ParamSpec[];
};
export declare class WorkflowParams {
    static readonly JUMP_PORT = "jump";
    static analyze(definition: WorkflowDefinition, registry: EntryHandlerRegistry, options?: WorkflowParamsOptions): Map<string, EntryParamFlow>;
    protected static _handler(entry: EntryDefinition, registry: EntryHandlerRegistry): {
        handler: AnyEntryHandler | null;
        config: Record<string, unknown>;
    };
    protected static _ports(h: {
        handler: AnyEntryHandler | null;
        config: Record<string, unknown>;
    }, used: Set<string> | undefined): string[];
    protected static _out(id: string, h: {
        handler: AnyEntryHandler | null;
        config: Record<string, unknown>;
    }, input: ParamSpec[], port: string): ParamSpec[];
    protected static _jumps(handlers: Map<string, {
        handler: AnyEntryHandler | null;
        config: Record<string, unknown>;
    }>, link: (from: string, port: string, to: string) => void): void;
}
