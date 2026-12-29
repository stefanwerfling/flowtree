// New: error of the workflow compiler
import {Exception} from '../Core/Exception.js';
import type {CompileIssue} from './CompiledWorkflow.js';

/**
 * CompileException - a workflow definition can not be compiled; carries all findings.
 */
export class CompileException extends Exception {

    public static readonly CODE_INVALID = 1;

    /**
     * Findings.
     */
    public readonly errors: readonly CompileIssue[];

    /**
     * Constructor.
     * @param {CompileIssue[]} errors
     */
    public constructor(errors: readonly CompileIssue[]) {
        const list = errors.map((e: CompileIssue): string => `${e.path === '' ? '(root)' : e.path}: ${e.message}`).join('; ');

        super(`Workflow can not be compiled: ${list}`, CompileException.CODE_INVALID);
        this.errors = errors;
    }

}