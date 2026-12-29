import { Exception } from '../Core/Exception.js';
import type { ModelIssue } from './ModelIssue.js';
export declare class ModelException extends Exception {
    static readonly CODE_INVALID = 1;
    readonly errors: readonly ModelIssue[];
    constructor(errors: readonly ModelIssue[], what?: string);
}
