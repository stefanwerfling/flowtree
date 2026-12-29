// New: error of the model layer (invalid workflow definitions / imports)
import {Exception} from '../Core/Exception.js';
import type {ModelIssue} from './ModelIssue.js';

/**
 * ModelException - a workflow definition (or import data) is invalid; carries all findings.
 */
export class ModelException extends Exception {

    public static readonly CODE_INVALID = 1;

    /**
     * Findings.
     */
    public readonly errors: readonly ModelIssue[];

    /**
     * Constructor.
     * @param {ModelIssue[]} errors
     * @param {string} what name of the checked data for the message
     */
    public constructor(errors: readonly ModelIssue[], what: string = 'workflow definition') {
        const list = errors.map((e: ModelIssue): string => `${e.path === '' ? '(root)' : e.path}: ${e.message}`).join('; ');

        super(`Invalid ${what}: ${list}`, ModelException.CODE_INVALID);
        this.errors = errors;
    }

}