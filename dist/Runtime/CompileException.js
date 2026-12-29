import { Exception } from '../Core/Exception.js';
export class CompileException extends Exception {
    static CODE_INVALID = 1;
    errors;
    constructor(errors) {
        const list = errors.map((e) => `${e.path === '' ? '(root)' : e.path}: ${e.message}`).join('; ');
        super(`Workflow can not be compiled: ${list}`, CompileException.CODE_INVALID);
        this.errors = errors;
    }
}
//# sourceMappingURL=CompileException.js.map