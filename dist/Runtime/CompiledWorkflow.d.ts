import type { CredentialRef, EntrySettings } from '../Schemas/index.js';
import type { Limits } from './Limits.js';
export type CompiledTarget = {
    entry: number;
    port: string;
} | {
    workflow: string | null;
    target: string;
};
export type CompiledEntry = {
    readonly id: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly name: string | null;
    readonly config: unknown;
    readonly credentials: Readonly<Record<string, CredentialRef>>;
    readonly settings: Readonly<EntrySettings>;
    readonly out: Readonly<Record<string, readonly CompiledTarget[]>>;
    readonly inputs: readonly string[];
};
export type CompiledWorkflow = {
    readonly format: 2;
    readonly id: string;
    readonly version: number;
    readonly name: string;
    readonly hash: string;
    readonly autoAdopt: boolean;
    readonly starts: readonly number[];
    readonly entries: readonly CompiledEntry[];
    readonly limits: Partial<Limits>;
    readonly trace: boolean | 'params';
};
export type CompileIssue = {
    path: string;
    message: string;
};
