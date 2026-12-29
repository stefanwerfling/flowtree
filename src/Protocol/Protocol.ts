// New: protocol version and validation of messages (node <-> node, node <-> UI)
import {type Schema, SchemaCompiler, type SchemaErrors} from 'vts';
import {ModelException} from '../Model/ModelException.js';
import {flattenSchemaErrors} from '../Model/ModelIssue.js';

/**
 * Protocol - messages are plain JSON, versioned (`protocol`) and validated with their vts schema on receipt
 * (SchemaRemoteStepRequest, SchemaRemoteStepResult, SchemaNodeHello, ...). No transport here.
 */
export class Protocol {

    public static readonly VERSION = 1;

    /**
     * Validate a received message.
     * @param {Schema<T>} schema
     * @param {unknown} data
     * @param {string} what message name for errors
     * @returns {T}
     * @throws {ModelException}
     */
    public static assert<T>(schema: Schema<T>, data: unknown, what: string): T {
        const errors: SchemaErrors = [];

        if (!SchemaCompiler.validate(schema, data, errors)) {
            throw new ModelException(flattenSchemaErrors(errors), what);
        }

        const version = (data as {protocol?: unknown;}).protocol;

        if (version !== undefined && version !== Protocol.VERSION) {
            throw new ModelException([{path: 'protocol', message: `unsupported version ${String(version)}, expected ${Protocol.VERSION}`}], what);
        }

        return data;
    }

}