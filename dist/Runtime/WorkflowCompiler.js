import { SchemaCompiler } from 'vts';
import { SchemaIssues } from '../Model/SchemaIssues.js';
import { WorkflowDefinitionValidator } from '../Model/WorkflowDefinitionValidator.js';
import { EntryOnError, TraceMode } from '../Schemas/index.js';
import { CompileException } from './CompileException.js';
import { Ports } from './Ports.js';
import { WorkflowHash } from './WorkflowHash.js';
export class WorkflowCompiler {
    static compile(data, handlers, options = {}) {
        const valid = WorkflowDefinitionValidator.validate(data);
        if (!valid.ok) {
            return { ok: false, errors: valid.errors, warnings: [] };
        }
        const def = valid.value;
        const errors = [];
        const warnings = [];
        const migrations = [];
        const anchors = WorkflowCompiler._anchors(def, handlers, errors);
        const scope = {
            anchor: (name) => anchors.get(name) ?? null
        };
        const prepared = def.entries.map((entry, i) => WorkflowCompiler._prepare(def, entry, `entries[${i}]`, handlers, errors, migrations, warnings, options, scope));
        const index = new Map(def.entries.map((e, i) => [e.id, i]));
        const out = def.entries.map(() => ({}));
        def.edges.forEach((edge, i) => {
            const from = index.get(edge.from.entry) ?? -1;
            const source = prepared[from];
            const port = edge.from.port.toLowerCase();
            if (source?.handler === null) {
                source.outputs.add(port);
            }
            if (source !== null && source !== undefined && !source.outputs.has(port)) {
                errors.push({ path: `edges[${i}].from.port`, message: `entry "${edge.from.entry}" (${source.def.type}) has no output port "${port}"` });
            }
            let target;
            if (edge.to === undefined) {
                target = { workflow: edge.target?.workflow ?? null, target: edge.target?.entry ?? '' };
            }
            else {
                const to = index.get(edge.to.entry) ?? -1;
                const toPort = (edge.to.port ?? Ports.IN).toLowerCase();
                const dest = prepared[to];
                if (dest?.handler === null && !dest.inputs.includes(toPort)) {
                    dest.inputs.push(toPort);
                }
                if (dest !== null && dest !== undefined && !dest.inputs.includes(toPort)) {
                    errors.push({ path: `edges[${i}].to.port`, message: `entry "${edge.to.entry}" (${dest.def.type}) has no input port "${toPort}"` });
                }
                target = { entry: to, port: toPort };
            }
            if (from >= 0) {
                const list = out[from][port] ?? [];
                list.push(target);
                out[from][port] = list;
            }
        });
        const starts = [];
        prepared.forEach((p, i) => {
            if (p?.handler?.start === true) {
                starts.push(i);
            }
            if (p !== null && p.handler?.join !== undefined) {
                const incoming = def.edges.filter((e) => e.to?.entry === p.def.id).length;
                if (incoming < 2 && !WorkflowCompiler._splitBefore(def, prepared, index, p.def.id)) {
                    warnings.push({ path: `entries[${i}]`, message: `join "${p.def.id}" has ${incoming} incoming edge(s), it only joins tokens of a split` });
                }
            }
        });
        if (starts.length === 0) {
            errors.push({ path: 'entries', message: 'no start entry' });
        }
        if (errors.length > 0) {
            return { ok: false, errors: errors, warnings: warnings };
        }
        const entries = prepared.map((p, i) => {
            const e = p.def;
            const handler = p.handler;
            return {
                id: e.id,
                type: handler?.type ?? e.type,
                typeVersion: handler?.version ?? e.typeVersion,
                name: e.name ?? null,
                config: p.config,
                credentials: e.credentials ?? {},
                settings: e.settings ?? {},
                out: out[i],
                inputs: p.inputs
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
    static assert(data, handlers, options = {}) {
        const result = WorkflowCompiler.compile(data, handlers, options);
        if (!result.ok) {
            throw new CompileException(result.errors);
        }
        return result.workflow;
    }
    static hash(def) {
        return WorkflowHash.of(def);
    }
    static _anchors(def, handlers, errors) {
        const anchors = new Map();
        def.entries.forEach((entry, i) => {
            const handler = handlers.resolve(entry.type, entry.typeVersion)?.handler;
            if (handler?.anchor === undefined) {
                return;
            }
            let name;
            try {
                name = handler.anchor(entry.config);
            }
            catch {
                return;
            }
            if (name === null || name === '') {
                return;
            }
            const other = anchors.get(name);
            if (other === undefined) {
                anchors.set(name, entry.id);
            }
            else {
                errors.push({ path: `entries[${i}].config`, message: `anchor "${name}" is used by entry "${other}" too` });
            }
        });
        return anchors;
    }
    static _prepare(def, entry, path, handlers, errors, migrations, warnings, options, scope) {
        const resolved = handlers.resolve(entry.type, entry.typeVersion);
        if (resolved === null && options.capabilities?.has(entry.type, entry.typeVersion) === true) {
            warnings.push({ path: `${path}.type`, message: `"${entry.type}" version ${entry.typeVersion} only on other nodes: config and ports not checked` });
            const outputs = new Set();
            if (entry.settings?.onError === EntryOnError.port) {
                outputs.add(Ports.ERROR);
            }
            if (entry.settings?.deadline !== undefined) {
                outputs.add(Ports.TIMEOUT);
            }
            return { def: entry, handler: null, config: entry.config, outputs: outputs, inputs: [Ports.IN] };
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
        const { handler } = resolved;
        let config = entry.config;
        if (resolved.migrate) {
            try {
                config = handler.migrate?.(config, entry.typeVersion);
                migrations.push({ entry: entry.id, fromVersion: entry.typeVersion, toVersion: handler.version });
            }
            catch (e) {
                errors.push({ path: `${path}.config`, message: `migration failed: ${e instanceof Error ? e.message : String(e)}` });
                return null;
            }
        }
        if (handler.configSchema !== undefined) {
            const schemaErrors = [];
            if (!SchemaCompiler.validate(handler.configSchema, config, schemaErrors)) {
                errors.push(...SchemaIssues.flatten(schemaErrors, `${path}.config`));
                return null;
            }
        }
        for (const cred of handler.credentials ?? []) {
            if (cred.required === true && entry.credentials?.[cred.name] === undefined) {
                errors.push({ path: `${path}.credentials`, message: `credential "${cred.name}" (${cred.type}) is required` });
            }
        }
        const info = { workflow: def.id, id: entry.id, type: handler.type, typeVersion: handler.version, name: entry.name ?? null };
        try {
            if (handler.compile !== undefined) {
                config = handler.compile(config, info, scope);
            }
        }
        catch (e) {
            errors.push({ path: `${path}.config`, message: e instanceof Error ? e.message : String(e) });
            return null;
        }
        const lower = (p) => p.name.toLowerCase();
        const outputs = new Set(handler.outputs(config).map(lower));
        if (entry.settings?.onError === EntryOnError.port) {
            outputs.add(Ports.ERROR);
        }
        if (entry.settings?.deadline !== undefined) {
            outputs.add(Ports.TIMEOUT);
        }
        const inputs = handler.inputs === undefined ? [Ports.IN] : handler.inputs(config).map(lower);
        return { def: entry, handler: handler, config: config, outputs: outputs, inputs: inputs };
    }
    static _splitBefore(def, prepared, index, entryId) {
        const seen = new Set([entryId]);
        const queue = [entryId];
        while (queue.length > 0) {
            const current = queue.shift();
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
    static _trace(def) {
        switch (def.settings?.trace) {
            case TraceMode.steps:
                return true;
            case TraceMode.params:
                return 'params';
            default:
                return false;
        }
    }
    static _limits(def) {
        const limits = def.settings?.limits;
        const result = {};
        if (limits !== undefined) {
            for (const key of ['maxSteps', 'maxRunTime', 'maxTokens', 'deadline']) {
                if (limits[key] !== undefined) {
                    result[key] = limits[key];
                }
            }
        }
        return result;
    }
}
//# sourceMappingURL=WorkflowCompiler.js.map