import { ParamSpecs } from './ParamSpecs.js';
export class WorkflowParams {
    static analyze(definition, registry, options = {}) {
        const entries = new Map(definition.entries.map((e) => [e.id, e]));
        const incoming = new Map();
        const outgoing = new Map();
        const successors = new Map();
        for (const edge of definition.edges) {
            if (edge.to === undefined || !entries.has(edge.to.entry) || !entries.has(edge.from.entry)) {
                continue;
            }
            const list = incoming.get(edge.to.entry) ?? [];
            list.push({ from: edge.from.entry, port: edge.from.port });
            incoming.set(edge.to.entry, list);
            outgoing.set(edge.from.entry, (outgoing.get(edge.from.entry) ?? new Set()).add(edge.from.port));
            successors.set(edge.from.entry, (successors.get(edge.from.entry) ?? new Set()).add(edge.to.entry));
        }
        const result = new Map();
        const handlers = new Map();
        for (const entry of definition.entries) {
            handlers.set(entry.id, WorkflowParams._handler(entry, registry));
        }
        const isStart = (id) => handlers.get(id)?.handler?.start === true;
        const queue = definition.entries.map((e) => e.id).filter(isStart);
        for (const id of queue) {
            for (const next of successors.get(id) ?? []) {
                if (!queue.includes(next)) {
                    queue.push(next);
                }
            }
        }
        queue.push(...definition.entries.map((e) => e.id).filter((id) => !queue.includes(id)));
        const queued = new Set(queue);
        let budget = Math.min(100_000, (definition.entries.length * (definition.edges.length + 2)) + 16);
        while (queue.length > 0 && budget-- > 0) {
            const id = queue.shift();
            queued.delete(id);
            const lists = [];
            if (isStart(id)) {
                lists.push([...options.start ?? []]);
            }
            for (const edge of incoming.get(id) ?? []) {
                const out = result.get(edge.from)?.outputs[edge.port];
                if (out !== undefined) {
                    lists.push(out);
                }
            }
            const input = ParamSpecs.union(lists);
            const before = result.get(id);
            const ports = WorkflowParams._ports(handlers.get(id), outgoing.get(id));
            const outputs = {};
            for (const port of ports) {
                outputs[port] = WorkflowParams._out(id, handlers.get(id), input, port);
            }
            const changed = before === undefined || !ParamSpecs.equals(before.input, input) ||
                ports.some((p) => before.outputs[p] === undefined || !ParamSpecs.equals(before.outputs[p], outputs[p]));
            result.set(id, { input: input, outputs: outputs });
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
    static _handler(entry, registry) {
        const resolved = registry.resolve(entry.type, entry.typeVersion);
        let config = entry.config;
        if (resolved === null) {
            return { handler: null, config: config };
        }
        if (resolved.migrate) {
            try {
                config = resolved.handler.migrate?.(structuredClone(config), entry.typeVersion) ?? config;
            }
            catch {
            }
        }
        return { handler: resolved.handler, config: config };
    }
    static _ports(h, used) {
        const ports = new Set();
        try {
            for (const port of h.handler?.outputs(h.config) ?? []) {
                ports.add(port.name);
            }
        }
        catch {
        }
        for (const port of used ?? []) {
            ports.add(port);
        }
        return [...ports];
    }
    static _out(id, h, input, port) {
        if (h.handler?.params === undefined) {
            return input;
        }
        let out;
        try {
            out = h.handler.params(h.config, input, port);
        }
        catch {
            return input;
        }
        const known = new Map(input.map((s) => [s.path, s]));
        return out.map((spec) => {
            const before = known.get(spec.path);
            if (before !== undefined && before.type === spec.type && before.source === spec.source) {
                return spec;
            }
            return { ...spec, source: spec.source ?? id };
        }).sort((a, b) => a.path.localeCompare(b.path));
    }
}
//# sourceMappingURL=WorkflowParams.js.map