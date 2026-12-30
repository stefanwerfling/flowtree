// New: compiled (executable, structured-cloneable) form of a workflow definition
import type {CredentialRef, EntrySettings} from '../Schemas/index.js';
import type {Limits} from './Limits.js';

/**
 * Target of an output port.
 * - entry index in this workflow + input port
 * - entry outside this workflow (cross-workflow edge, resolved at run time; workflow null = search the loaded ones)
 */
export type CompiledTarget =
    {entry: number; port: string;} |
    {workflow: string | null; target: string;};

/**
 * Compiled entry.
 */
export type CompiledEntry = {
    readonly id: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly name: string | null;
    readonly config: unknown;
    readonly credentials: Readonly<Record<string, CredentialRef>>;
    readonly settings: Readonly<EntrySettings>;

    /**
     * Output port (lower-cased) -> targets (several targets = implicit split).
     */
    readonly out: Readonly<Record<string, readonly CompiledTarget[]>>;
    readonly inputs: readonly string[];
};

/**
 * Compiled workflow.
 */
export type CompiledWorkflow = {
    readonly format: 2;
    readonly id: string;
    readonly version: number;
    readonly name: string;

    /**
     * Hash of the executable part of the definition (without name, description, ui, meta).
     */
    readonly hash: string;
    readonly autoAdopt: boolean;

    /**
     * Entry indices of start entries.
     */
    readonly starts: readonly number[];
    readonly entries: readonly CompiledEntry[];
    readonly limits: Partial<Limits>;

    /**
     * Trace mode of the settings: false (off), true (steps), 'params' (steps with input and output params).
     */
    readonly trace: boolean | 'params';
};

/**
 * Finding of the compiler.
 */
export type CompileIssue = {
    path: string;
    message: string;
};