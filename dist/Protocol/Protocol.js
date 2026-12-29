import { SchemaCompiler } from 'vts';
import { ModelException } from '../Model/ModelException.js';
import { flattenSchemaErrors } from '../Model/ModelIssue.js';
export class Protocol {
    static VERSION = 1;
    static assert(schema, data, what) {
        const errors = [];
        if (!SchemaCompiler.validate(schema, data, errors)) {
            throw new ModelException(flattenSchemaErrors(errors), what);
        }
        const version = data.protocol;
        if (version !== undefined && version !== Protocol.VERSION) {
            throw new ModelException([{ path: 'protocol', message: `unsupported version ${String(version)}, expected ${Protocol.VERSION}` }], what);
        }
        return data;
    }
}
//# sourceMappingURL=Protocol.js.map