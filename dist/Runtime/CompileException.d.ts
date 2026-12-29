import { Exception } from '../Core/Exception.js';
import type { CompileIssue } from './CompiledWorkflow.js';
export declare class CompileException extends Exception {
    static readonly CODE_INVALID = 1;
    readonly errors: readonly CompileIssue[];
    constructor(errors: readonly CompileIssue[]);
}
