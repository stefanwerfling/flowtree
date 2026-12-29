import { Exception } from '../Core/Exception.js';
export class ModelException extends Exception {
    static CODE_INVALID = 1;
    errors;
    constructor(errors, what = 'workflow definition') {
        const list = errors.map((e) => `${e.path === '' ? '(root)' : e.path}: ${e.message}`).join('; ');
        super(`Invalid ${what}: ${list}`, ModelException.CODE_INVALID);
        this.errors = errors;
    }
}
//# sourceMappingURL=ModelException.js.map