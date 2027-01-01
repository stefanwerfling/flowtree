import { SchemaCompiler } from 'vts';
import { PlacementMode, SchemaWorkflowDefinition } from '../Schemas/index.js';
import { ModelException } from './ModelException.js';
import { SchemaIssues } from './SchemaIssues.js';
export class WorkflowDefinitionValidator {
    static FORMAT = 2;
    static validate(data) {
        const schemaErrors = [];
        if (!SchemaCompiler.validate(SchemaWorkflowDefinition, data, schemaErrors)) {
            return { ok: false, errors: SchemaIssues.flatten(schemaErrors) };
        }
        const errors = WorkflowDefinitionValidator._check(data);
        return errors.length > 0 ? { ok: false, errors: errors } : { ok: true, value: data };
    }
    static assert(data) {
        const result = WorkflowDefinitionValidator.validate(data);
        if (!result.ok) {
            throw new ModelException(result.errors);
        }
        return result.value;
    }
    static _check(def) {
        const errors = [];
        const add = (path, message) => {
            errors.push({ path: path, message: message });
        };
        const int = (path, value, min) => {
            if (value !== undefined && value !== null && (!Number.isInteger(value) || value < min)) {
                add(path, `expected an integer >= ${min}`);
            }
        };
        const nonEmpty = (path, value) => {
            if (value !== undefined && value === '') {
                add(path, 'must not be empty');
            }
        };
        if (def.format !== WorkflowDefinitionValidator.FORMAT) {
            add('format', `expected ${WorkflowDefinitionValidator.FORMAT}`);
        }
        nonEmpty('id', def.id);
        int('version', def.version, 1);
        nonEmpty('tenant', def.tenant);
        const limits = def.settings?.limits;
        if (limits !== undefined) {
            int('settings.limits.maxSteps', limits.maxSteps, 1);
            int('settings.limits.maxRunTime', limits.maxRunTime, 1);
            int('settings.limits.maxTokens', limits.maxTokens, 1);
            int('settings.limits.deadline', limits.deadline, 0);
        }
        nonEmpty('settings.errorWorkflow', def.settings?.errorWorkflow);
        const retention = def.settings?.retention;
        if (retention !== undefined) {
            int('settings.retention.days', retention.days, 0);
            int('settings.retention.failedDays', retention.failedDays, 0);
        }
        const ids = new Set();
        def.entries.forEach((entry, i) => {
            const p = `entries[${i}]`;
            nonEmpty(`${p}.id`, entry.id);
            nonEmpty(`${p}.type`, entry.type);
            int(`${p}.typeVersion`, entry.typeVersion, 1);
            if (ids.has(entry.id)) {
                add(`${p}.id`, `duplicate entry id "${entry.id}"`);
            }
            ids.add(entry.id);
            for (const [name, cref] of Object.entries(entry.credentials ?? {})) {
                nonEmpty(`${p}.credentials.${name}.id`, cref.id);
                nonEmpty(`${p}.credentials.${name}.type`, cref.type);
            }
            const settings = entry.settings;
            if (settings !== undefined) {
                int(`${p}.settings.timeout`, settings.timeout, 1);
                int(`${p}.settings.deadline`, settings.deadline, 0);
                if (settings.retry !== undefined) {
                    WorkflowDefinitionValidator._checkRetry(`${p}.settings.retry`, settings.retry, add, int);
                }
                if (settings.placement !== undefined) {
                    WorkflowDefinitionValidator._checkPlacement(`${p}.settings.placement`, settings.placement, add);
                }
            }
        });
        def.edges.forEach((edge, i) => {
            const p = `edges[${i}]`;
            if (!ids.has(edge.from.entry)) {
                add(`${p}.from.entry`, `unknown entry "${edge.from.entry}"`);
            }
            if ((edge.to === undefined) === (edge.target === undefined)) {
                add(p, 'needs exactly one of to and target');
            }
            if (edge.to !== undefined && !ids.has(edge.to.entry)) {
                add(`${p}.to.entry`, `unknown entry "${edge.to.entry}"`);
            }
            nonEmpty(`${p}.target.entry`, edge.target?.entry);
            nonEmpty(`${p}.target.workflow`, edge.target?.workflow);
        });
        return errors;
    }
    static _checkRetry(p, retry, add, int) {
        int(`${p}.max`, retry.max, 0);
        int(`${p}.delay`, retry.delay, 0);
        if (retry.backoff !== undefined && retry.backoff < 1) {
            add(`${p}.backoff`, 'expected a number >= 1');
        }
    }
    static _checkPlacement(p, placement, add) {
        if (placement.mode === PlacementMode.pinned && (placement.node === undefined || placement.node === '')) {
            add(`${p}.node`, 'is required for mode pinned');
        }
        if (placement.mode === PlacementMode.label && Object.keys(placement.labels ?? {}).length === 0) {
            add(`${p}.labels`, 'is required for mode label');
        }
    }
}
//# sourceMappingURL=WorkflowDefinitionValidator.js.map