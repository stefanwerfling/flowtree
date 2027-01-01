// New: compiles a workflow definition (format 2) into an executable CompiledWorkflow
import {SchemaCompiler, type SchemaErrors} from 'vts';
import {SchemaIssues} from '../Model/SchemaIssues.js';
import {WorkflowDefinitionValidator} from '../Model/WorkflowDefinitionValidator.js';
import {EntryOnError, TraceMode, type EdgeDefinition, type EntryDefinition, type WorkflowDefinition} from '../Schemas/index.js';
import {CompileException} from './CompileException.js';
import type {CompiledEntry, CompiledTarget, CompiledWorkflow, CompileIssue} from './CompiledWorkflow.js';
import type {CompileScope, EntryInfo, PortDefinition} from './EntryHandler.js';
import type {CapabilityIndex} from '../Spi/ExecutionRouter.js';
import type {AnyEntryHandler, EntryHandlerRegistry} from './EntryHandlerRegistry.js';
import {Ports} from './Ports.js';
import {WorkflowHash} from './WorkflowHash.js';

/**
 * Result of WorkflowCompiler.compile().
 */
export type CompileResult =
    {ok: true; workflow: CompiledWorkflow; warnings: CompileIssue[]; migrations: CompileMigration[];} |
    {ok: false; errors: CompileIssue[]; warnings: CompileIssue[];};

/**
 * Options of WorkflowCompiler.compile().
 */
export type CompileOptions = {

    /**
     * Entry types available on other nodes: entries of such a type compile without a local handler (config and ports
     * not checked, warning), the router sends them to a capable node.
     */
    capabilities?: CapabilityIndex;
};

/**
 * Config migrated to a newer handler version.
 */
export type CompileMigration = {
    entry: string;
    fromVersion: number;
    toVersion: number;
};

/**
 * Prepared entry during compile.
 */
type Prepared = {
    def: EntryDefinition;

    /**
     * Null: remote-only type (CompileOptions.capabilities).
     */
    handler: AnyEntryHandler | null;
    config: unknown;
    outputs: Set<string>;
    inputs: string[];
};

/**
 * WorkflowCompiler - checks a definition against the registered handlers and builds the CompiledWorkflow:
 * definition valid (WorkflowDefinitionValidator), entry types known, handler version or migration, config valid for the
 * handler schema, edges from known output ports to known input ports, required credentials given, at least one start
 * entry. All findings are reported at once.
 *
 * Implicit ports: `error` when settings.onError is port, `timeout` when settings.deadline is set.
 */
export class WorkflowCompiler {

    /**
     * Compile.
     * @param {unknown} data workflow definition
     * @param {EntryHandlerRegistry} handlers
     * @param {CompileOptions} options
     * @returns {CompileResult}
     */
    public static compile(data: unknown, handlers: EntryHandlerRegistry, options: CompileOptions = {}): CompileResult {
        const valid = WorkflowDefinitionValidator.validate(data);

        if (!valid.ok) {
            return {ok: false, errors: valid.errors, warnings: []};
        }

        const def = valid.value;
        const errors: CompileIssue[] = [];
        const warnings: CompileIssue[] = [];
        const migrations: CompileMigration[] = [];
        const anchors = WorkflowCompiler._anchors(def, handlers, errors);
        const scope: CompileScope = {
            anchor: (name: string): string | null => anchors.get(name) ?? null
        };
        const prepared: (Prepared | null)[] = def.entries.map((entry: EntryDefinition, i: number): Prepared | null => WorkflowCompiler._prepare(def, entry, `entries[${i}]`, handlers, errors, migrations, warnings, options, scope));
        const index = new Map<string, number>(def.entries.map((e: EntryDefinition, i: number): [string, number] => [e.id, i]));
        const out: Record<string, CompiledTarget[]>[] = def.entries.map((): Record<string, CompiledTarget[]> => ({}));

        def.edges.forEach((edge: EdgeDefinition, i: number): void => {
            const from = index.get(edge.from.entry) ?? -1;
            const source = prepared[from];
            const port = edge.from.port.toLowerCase();

            if (source?.handler === null) {
                source.outputs.add(port);
            }

            if (source !== null && source !== undefined && !source.outputs.has(port)) {
                errors.push({path: `edges[${i}].from.port`, message: `entry "${edge.from.entry}" (${source.def.type}) has no output port "${port}"`});
            }

            let target: CompiledTarget;

            if (edge.to === undefined) {
                target = {workflow: edge.target?.workflow ?? null, target: edge.target?.entry ?? ''};
            } else {
                const to = index.get(edge.to.entry) ?? -1;
                const toPort = (edge.to.port ?? Ports.IN).toLowerCase();
                const dest = prepared[to];

                if (dest?.handler === null && !dest.inputs.includes(toPort)) {
                    dest.inputs.push(toPort);
                }

                if (dest !== null && dest !== undefined && !dest.inputs.includes(toPort)) {
                    errors.push({path: `edges[${i}].to.port`, message: `entry "${edge.to.entry}" (${dest.def.type}) has no input port "${toPort}"`});
                }

                target = {entry: to, port: toPort};
            }

            if (from >= 0) {
                const list = out[from][port] ?? [];

                list.push(target);
                out[from][port] = list;
            }
        });

        const starts: number[] = [];

        prepared.forEach((p: Prepared | null, i: number): void => {
            if (p?.handler?.start === true) {
                starts.push(i);
            }

            if (p !== null && p.handler?.join !== undefined) {
                const incoming = def.edges.filter((e: EdgeDefinition): boolean => e.to?.entry === p.def.id).length;

                if (incoming < 2 && !WorkflowCompiler._splitBefore(def, prepared, index, p.def.id)) {
                    warnings.push({path: `entries[${i}]`, message: `join "${p.def.id}" has ${incoming} incoming edge(s), it only joins tokens of a split`});
                }
            }
        });

        if (starts.length === 0) {
            errors.push({path: 'entries', message: 'no start entry'});
        }

        if (errors.length > 0) {
            return {ok: false, errors: errors, warnings: warnings};
        }

        const entries = prepared.map((p: Prepared | null, i: number): CompiledEntry => {
            const e = (p as Prepared).def;

            const handler = (p as Prepared).handler;

            return {
                id: e.id,
                type: handler?.type ?? e.type,
                typeVersion: handler?.version ?? e.typeVersion,
                name: e.name ?? null,
                config: (p as Prepared).config,
                credentials: e.credentials ?? {},
                settings: e.settings ?? {},
                out: out[i],
                inputs: (p as Prepared).inputs
            };
        });

        return {
            ok: true,
            warnings: warnings,
            migrations: migrations,
            workflow: {
                format: 2,
                id: def.id,
                version: def.version,
                name: def.name,
                hash: WorkflowCompiler.hash(def),
                autoAdopt: def.settings?.autoAdopt ?? false,
                starts: starts,
                entries: entries,
                limits: WorkflowCompiler._limits(def),
                trace: WorkflowCompiler._trace(def)
            }
        };
    }

    /**
     * Compile or throw CompileException.
     * @param {unknown} data
     * @param {EntryHandlerRegistry} handlers
     * @param {CompileOptions} options
     * @returns {CompiledWorkflow}
     */
    public static assert(data: unknown, handlers: EntryHandlerRegistry, options: CompileOptions = {}): CompiledWorkflow {
        const result = WorkflowCompiler.compile(data, handlers, options);

        if (!result.ok) {
            throw new CompileException(result.errors);
        }

        return result.workflow;
    }

    /**
     * Hash of a definition (see WorkflowHash).
     * @param {WorkflowDefinition} def
     * @returns {string}
     */
    public static hash(def: WorkflowDefinition): string {
        return WorkflowHash.of(def);
    }

    /**
     * Anchors of the workflow (EntryHandler.anchor): name -> entry id. A name used twice is an error.
     * @param {WorkflowDefinition} def
     * @param {EntryHandlerRegistry} handlers
     * @param {CompileIssue[]} errors
     * @returns {Map<string, string>}
     */
    protected static _anchors(def: WorkflowDefinition, handlers: EntryHandlerRegistry, errors: CompileIssue[]): Map<string, string> {
        const anchors = new Map<string, string>();

        def.entries.forEach((entry: EntryDefinition, i: number): void => {
            const handler = handlers.resolve(entry.type, entry.typeVersion)?.handler;

            if (handler?.anchor === undefined) {
                return;
            }

            let name: string | null;

            try {
                name = handler.anchor(entry.config);
            } catch {
                // an invalid config is reported by _prepare()
                return;
            }

            if (name === null || name === '') {
                return;
            }

            const other = anchors.get(name);

            if (other === undefined) {
                anchors.set(name, entry.id);
            } else {
                errors.push({path: `entries[${i}].config`, message: `anchor "${name}" is used by entry "${other}" too`});
            }
        });

        return anchors;
    }

    /**
     * Resolve the handler, migrate and check the config of one entry.
     * @param {WorkflowDefinition} def
     * @param {EntryDefinition} entry
     * @param {string} path
     * @param {EntryHandlerRegistry} handlers
     * @param {CompileIssue[]} errors
     * @param {CompileMigration[]} migrations
     * @param {CompileIssue[]} warnings
     * @param {CompileOptions} options
     * @param {CompileScope} scope
     * @returns {Prepared|null}
     */
    protected static _prepare(
        def: WorkflowDefinition,
        entry: EntryDefinition,
        path: string,
        handlers: EntryHandlerRegistry,
        errors: CompileIssue[],
        migrations: CompileMigration[],
        warnings: CompileIssue[],
        options: CompileOptions,
        scope: CompileScope
    ): Prepared | null {
        const resolved = handlers.resolve(entry.type, entry.typeVersion);

        if (resolved === null && options.capabilities?.has(entry.type, entry.typeVersion) === true) {
            warnings.push({path: `${path}.type`, message: `"${entry.type}" version ${entry.typeVersion} only on other nodes: config and ports not checked`});

            const outputs = new Set<string>();

            if (entry.settings?.onError === EntryOnError.port) {
                outputs.add(Ports.ERROR);
            }

            if (entry.settings?.deadline !== undefined) {
                outputs.add(Ports.TIMEOUT);
            }

            return {def: entry, handler: null, config: entry.config, outputs: outputs, inputs: [Ports.IN]};
        }

        if (resolved === null) {
            const versions = handlers.versions(entry.type);

            errors.push({
                path: `${path}.type`,
                message: versions.length === 0 ?
                    `unknown entry type "${entry.type}"` :
                    `no handler for "${entry.type}" version ${entry.typeVersion} (registered: ${versions.join(', ')})`
            });

            return null;
        }

        const {handler} = resolved;
        let config: unknown = entry.config;

        if (resolved.migrate) {
            try {
                config = handler.migrate?.(config, entry.typeVersion);
                migrations.push({entry: entry.id, fromVersion: entry.typeVersion, toVersion: handler.version});
            } catch (e) {
                errors.push({path: `${path}.config`, message: `migration failed: ${e instanceof Error ? e.message : String(e)}`});
                return null;
            }
        }

        if (handler.configSchema !== undefined) {
            const schemaErrors: SchemaErrors = [];

            if (!SchemaCompiler.validate(handler.configSchema, config, schemaErrors)) {
                errors.push(...SchemaIssues.flatten(schemaErrors, `${path}.config`));
                return null;
            }
        }

        for (const cred of handler.credentials ?? []) {
            if (cred.required === true && entry.credentials?.[cred.name] === undefined) {
                errors.push({path: `${path}.credentials`, message: `credential "${cred.name}" (${cred.type}) is required`});
            }
        }

        const info: EntryInfo = {workflow: def.id, id: entry.id, type: handler.type, typeVersion: handler.version, name: entry.name ?? null};

        try {
            if (handler.compile !== undefined) {
                config = handler.compile(config, info, scope);
            }
        } catch (e) {
            errors.push({path: `${path}.config`, message: e instanceof Error ? e.message : String(e)});
            return null;
        }

        const lower = (p: PortDefinition): string => p.name.toLowerCase();
        const outputs = new Set<string>(handler.outputs(config).map(lower));

        if (entry.settings?.onError === EntryOnError.port) {
            outputs.add(Ports.ERROR);
        }

        if (entry.settings?.deadline !== undefined) {
            outputs.add(Ports.TIMEOUT);
        }

        const inputs = handler.inputs === undefined ? [Ports.IN] : handler.inputs(config).map(lower);

        return {def: entry, handler: handler, config: config, outputs: outputs, inputs: inputs};
    }

    /**
     * An entry that may split (EntryHandler.split) comes before an entry: then a join there with one incoming edge is
     * the split / join pattern, not a mistake.
     * @param {WorkflowDefinition} def
     * @param {(Prepared|null)[]} prepared
     * @param {Map<string, number>} index
     * @param {string} entryId
     * @returns {boolean}
     * @protected
     */
    protected static _splitBefore(def: WorkflowDefinition, prepared: (Prepared | null)[], index: Map<string, number>, entryId: string): boolean {
        const seen = new Set<string>([entryId]);
        const queue = [entryId];

        while (queue.length > 0) {
            const current = queue.shift() as string;

            for (const edge of def.edges) {
                if (edge.to?.entry !== current || seen.has(edge.from.entry)) {
                    continue;
                }

                if (prepared[index.get(edge.from.entry) ?? -1]?.handler?.split === true) {
                    return true;
                }

                seen.add(edge.from.entry);
                queue.push(edge.from.entry);
            }
        }

        return false;
    }

    /**
     * Trace mode of the definition settings.
     * @param {WorkflowDefinition} def
     * @returns {boolean|string}
     */
    protected static _trace(def: WorkflowDefinition): CompiledWorkflow['trace'] {
        switch (def.settings?.trace) {
            case TraceMode.steps:
                return true;

            case TraceMode.params:
                return 'params';

            default:
                return false;
        }
    }

    /**
     * Limits of the definition settings.
     * @param {WorkflowDefinition} def
     * @returns {Partial<Limits>}
     */
    protected static _limits(def: WorkflowDefinition): CompiledWorkflow['limits'] {
        const limits = def.settings?.limits;
        const result: Record<string, number | null> = {};

        if (limits !== undefined) {
            for (const key of ['maxSteps', 'maxRunTime', 'maxTokens', 'deadline'] as const) {
                if (limits[key] !== undefined) {
                    result[key] = limits[key];
                }
            }
        }

        return result;
    }

}