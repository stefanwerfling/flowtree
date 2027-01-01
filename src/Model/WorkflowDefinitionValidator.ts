// New: validation of workflow definitions, format 2 (vts schema + semantic checks)
import {SchemaCompiler, type SchemaErrors} from 'vts';
import {EntryRetry, PlacementHint, PlacementMode, SchemaWorkflowDefinition, WorkflowDefinition} from '../Schemas/index.js';
import {ModelException} from './ModelException.js';
import type {ModelIssue, ModelResult} from './ModelIssue.js';
import {SchemaIssues} from './SchemaIssues.js';

/**
 * WorkflowDefinitionValidator - checks a workflow definition (format 2): the structure via the generated vts schema
 * (`schemas/schema.json`, vtseditor) and what a schema cannot express — integers, ranges, unique entry ids, edges that
 * point to existing entries, placement details. Entry configs are checked later by the handlers (compiler).
 */
export class WorkflowDefinitionValidator {

    public static readonly FORMAT = 2;

    /**
     * Validate.
     * @param {unknown} data
     * @returns {ModelResult<WorkflowDefinition>}
     */
    public static validate(data: unknown): ModelResult<WorkflowDefinition> {
        const schemaErrors: SchemaErrors = [];

        if (!SchemaCompiler.validate(SchemaWorkflowDefinition, data, schemaErrors)) {
            return {ok: false, errors: SchemaIssues.flatten(schemaErrors)};
        }

        const errors = WorkflowDefinitionValidator._check(data);

        return errors.length > 0 ? {ok: false, errors: errors} : {ok: true, value: data};
    }

    /**
     * Validate and return the typed definition, throw ModelException with all findings otherwise.
     * @param {unknown} data
     * @returns {WorkflowDefinition}
     */
    public static assert(data: unknown): WorkflowDefinition {
        const result = WorkflowDefinitionValidator.validate(data);

        if (!result.ok) {
            throw new ModelException(result.errors);
        }

        return result.value;
    }

    /**
     * Semantic checks of a structurally valid definition.
     * @param {WorkflowDefinition} def
     * @returns {ModelIssue[]}
     */
    protected static _check(def: WorkflowDefinition): ModelIssue[] {
        const errors: ModelIssue[] = [];
        const add = (path: string, message: string): void => {
            errors.push({path: path, message: message});
        };
        const int = (path: string, value: number | null | undefined, min: number): void => {
            if (value !== undefined && value !== null && (!Number.isInteger(value) || value < min)) {
                add(path, `expected an integer >= ${min}`);
            }
        };
        const nonEmpty = (path: string, value: string | undefined): void => {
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

        const ids = new Set<string>();

        def.entries.forEach((entry: WorkflowDefinition['entries'][number], i: number): void => {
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

        def.edges.forEach((edge: WorkflowDefinition['edges'][number], i: number): void => {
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

    /**
     * Check a retry setting.
     * @param {string} p
     * @param {EntryRetry} retry
     * @param {Function} add
     * @param {Function} int
     */
    protected static _checkRetry(
        p: string,
        retry: EntryRetry,
        add: (path: string, message: string) => void,
        int: (path: string, value: number | undefined, min: number) => void
    ): void {
        int(`${p}.max`, retry.max, 0);
        int(`${p}.delay`, retry.delay, 0);

        if (retry.backoff !== undefined && retry.backoff < 1) {
            add(`${p}.backoff`, 'expected a number >= 1');
        }
    }

    /**
     * Check a placement hint.
     * @param {string} p
     * @param {PlacementHint} placement
     * @param {Function} add
     */
    protected static _checkPlacement(p: string, placement: PlacementHint, add: (path: string, message: string) => void): void {
        if (placement.mode === PlacementMode.pinned && (placement.node === undefined || placement.node === '')) {
            add(`${p}.node`, 'is required for mode pinned');
        }

        if (placement.mode === PlacementMode.label && Object.keys(placement.labels ?? {}).length === 0) {
            add(`${p}.labels`, 'is required for mode label');
        }
    }

}