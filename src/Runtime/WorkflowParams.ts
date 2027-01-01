// New: design-time data flow of the params (U1, docs/ui-roadmap.md): which params arrive at each entry
import type {EntryDefinition, ParamSpec, WorkflowDefinition} from '../Schemas/index.js';
import type {AnyEntryHandler, EntryHandlerRegistry} from './EntryHandlerRegistry.js';
import {ParamSpecs} from './ParamSpecs.js';

/**
 * Params of one entry.
 */
export type EntryParamFlow = {

    /**
     * Params arriving (union of all incoming edges; start entries: the start params).
     */
    input: ParamSpec[];

    /**
     * Params leaving, per output port.
     */
    outputs: Record<string, ParamSpec[]>;
};

/**
 * Options of the analysis.
 */
export type WorkflowParamsOptions = {

    /**
     * Params a process is started with (e.g. declared by the caller), before the start entry adds its form.
     */
    start?: readonly ParamSpec[];
};

/**
 * WorkflowParams - which params a token carries at each entry, without running anything: every entry maps the params
 * arriving to the params leaving per port (`EntryHandler.params`, default unchanged); at entries with several
 * incoming edges the lists are merged (a param missing on one edge is `partial`). Loops are iterated to a fix point.
 * Unknown entry types, broken configs or throwing handlers pass the params on unchanged, so the analysis works on
 * drafts.
 */
export class WorkflowParams {

    /**
     * Pseudo port of a jump (EntryHandler.jumpTo) in the analysis.
     */
    public static readonly JUMP_PORT = 'jump';

    /**
     * Analyse a definition.
     * @param {WorkflowDefinition} definition
     * @param {EntryHandlerRegistry} registry
     * @param {WorkflowParamsOptions} options
     * @returns {Map<string, EntryParamFlow>} by entry id
     */
    public static analyze(definition: WorkflowDefinition, registry: EntryHandlerRegistry, options: WorkflowParamsOptions = {}): Map<string, EntryParamFlow> {
        const entries = new Map<string, EntryDefinition>(definition.entries.map((e: EntryDefinition): [string, EntryDefinition] => [e.id, e]));
        const incoming = new Map<string, {from: string; port: string;}[]>();
        const outgoing = new Map<string, Set<string>>();
        const successors = new Map<string, Set<string>>();

        const result = new Map<string, EntryParamFlow>();
        const handlers = new Map<string, {handler: AnyEntryHandler | null; config: Record<string, unknown>;}>();

        for (const entry of definition.entries) {
            handlers.set(entry.id, WorkflowParams._handler(entry, registry));
        }

        const link = (from: string, port: string, to: string): void => {
            const list = incoming.get(to) ?? [];

            list.push({from: from, port: port});
            incoming.set(to, list);

            outgoing.set(from, (outgoing.get(from) ?? new Set<string>()).add(port));
            successors.set(from, (successors.get(from) ?? new Set<string>()).add(to));
        };

        for (const edge of definition.edges) {
            if (edge.to === undefined || !entries.has(edge.to.entry) || !entries.has(edge.from.entry)) {
                continue;
            }

            link(edge.from.entry, edge.from.port, edge.to.entry);
        }

        WorkflowParams._jumps(handlers, link);

        const isStart = (id: string): boolean => handlers.get(id)?.handler?.start === true;
        // breadth first from the starts, then the rest: a graph without loops needs (almost) one pass
        const queue: string[] = definition.entries.map((e: EntryDefinition): string => e.id).filter(isStart);

        // for-of also visits the ids appended while iterating
        for (const id of queue) {
            for (const next of successors.get(id) ?? []) {
                if (!queue.includes(next)) {
                    queue.push(next);
                }
            }
        }

        queue.push(...definition.entries.map((e: EntryDefinition): string => e.id).filter((id: string): boolean => !queue.includes(id)));

        const queued = new Set<string>(queue);
        // loops re-evaluate entries until nothing changes; the cap only guards against handlers that never settle
        let budget = Math.min(100_000, (definition.entries.length * (definition.edges.length + 2)) + 16);

        while (queue.length > 0 && budget-- > 0) {
            const id = queue.shift()!;

            queued.delete(id);

            const lists: ParamSpec[][] = [];

            if (isStart(id)) {
                lists.push([...options.start ?? []]);
            }

            for (const edge of incoming.get(id) ?? []) {
                const out = result.get(edge.from)?.outputs[edge.port];

                // not evaluated yet (loop back edge): unknown, not empty
                if (out !== undefined) {
                    lists.push(out);
                }
            }

            const input = ParamSpecs.union(lists);
            const before = result.get(id);
            const ports = WorkflowParams._ports(handlers.get(id)!, outgoing.get(id));
            const outputs: Record<string, ParamSpec[]> = {};

            for (const port of ports) {
                outputs[port] = WorkflowParams._out(id, handlers.get(id)!, input, port);
            }

            const changed = before === undefined || !ParamSpecs.equals(before.input, input) ||
                ports.some((p: string): boolean => before.outputs[p] === undefined || !ParamSpecs.equals(before.outputs[p], outputs[p]));

            result.set(id, {input: input, outputs: outputs});

            if (changed) {
                for (const next of successors.get(id) ?? []) {
                    if (!queued.has(next)) {
                        queue.push(next);
                        queued.add(next);
                    }
                }
            }
        }

        return result;
    }

    /**
     * Handler and (migrated) config of an entry; null when unknown.
     * @param {EntryDefinition} entry
     * @param {EntryHandlerRegistry} registry
     * @returns {{handler: AnyEntryHandler|null, config: Record<string, unknown>}}
     * @protected
     */
    protected static _handler(entry: EntryDefinition, registry: EntryHandlerRegistry): {handler: AnyEntryHandler | null; config: Record<string, unknown>;} {
        const resolved = registry.resolve(entry.type, entry.typeVersion);
        let config: Record<string, unknown> = entry.config;

        if (resolved === null) {
            return {handler: null, config: config};
        }

        if (resolved.migrate) {
            try {
                config = resolved.handler.migrate?.(structuredClone(config), entry.typeVersion) as Record<string, unknown> ?? config;
            } catch {
                // keep the stored config
            }
        }

        return {handler: resolved.handler, config: config};
    }

    /**
     * Output ports: declared by the handler plus ports used by edges (e.g. error).
     * @param {{handler: AnyEntryHandler|null, config: Record<string, unknown>}} h
     * @param {Set<string>|undefined} used
     * @returns {string[]}
     * @protected
     */
    protected static _ports(h: {handler: AnyEntryHandler | null; config: Record<string, unknown>;}, used: Set<string> | undefined): string[] {
        const ports = new Set<string>();

        try {
            for (const port of h.handler?.outputs(h.config) ?? []) {
                ports.add(port.name);
            }
        } catch {
            // incomplete config: only the ports in use
        }

        for (const port of used ?? []) {
            ports.add(port);
        }

        return [...ports];
    }

    /**
     * Params leaving on a port; new or changed params get the entry as source.
     * @param {string} id
     * @param {{handler: AnyEntryHandler|null, config: Record<string, unknown>}} h
     * @param {ParamSpec[]} input
     * @param {string} port
     * @returns {ParamSpec[]}
     * @protected
     */
    protected static _out(id: string, h: {handler: AnyEntryHandler | null; config: Record<string, unknown>;}, input: ParamSpec[], port: string): ParamSpec[] {
        if (h.handler?.params === undefined) {
            return input;
        }

        let out: readonly ParamSpec[];

        try {
            out = h.handler.params(h.config, input, port);
        } catch {
            return input;
        }

        const known = new Map<string, ParamSpec>(input.map((s: ParamSpec): [string, ParamSpec] => [s.path, s]));

        return out.map((spec: ParamSpec): ParamSpec => {
            const before = known.get(spec.path);

            if (before !== undefined && before.type === spec.type && before.source === spec.source) {
                return spec;
            }

            return {...spec, source: spec.source ?? id};
        }).sort((a: ParamSpec, b: ParamSpec): number => a.path.localeCompare(b.path));
    }

    /**
     * Jumps (EntryHandler.jumpTo) to Anchors (EntryHandler.anchor) as edges on the port JUMP_PORT.
     * @param {Map} handlers by entry id
     * @param {Function} link adds an edge
     */
    protected static _jumps(
        handlers: Map<string, {handler: AnyEntryHandler | null; config: Record<string, unknown>;}>,
        link: (from: string, port: string, to: string) => void
    ): void {
        const anchors = new Map<string, string>();
        const name = (fn: () => string | null): string | null => {
            try {
                return fn();
            } catch {
                return null;
            }
        };

        for (const [id, h] of handlers) {
            const anchor = h.handler?.anchor === undefined ? null : name((): string | null => h.handler!.anchor!(h.config));

            if (anchor !== null && anchor !== '' && !anchors.has(anchor)) {
                anchors.set(anchor, id);
            }
        }

        for (const [id, h] of handlers) {
            const to = h.handler?.jumpTo === undefined ? null : name((): string | null => h.handler!.jumpTo!(h.config));
            const target = to === null ? undefined : anchors.get(to);

            if (target !== undefined) {
                link(id, WorkflowParams.JUMP_PORT, target);
            }
        }
    }

}