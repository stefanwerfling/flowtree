import { PlacementMode } from '../Schemas/index.js';
const LOCAL = { target: 'local' };
export class PlacementRouter {
    _directory;
    constructor(directory) {
        this._directory = directory;
    }
    static capable(node, step) {
        return node.draining !== true &&
            (node.handlers[step.type]?.includes(step.typeVersion) ?? false) &&
            step.credentials.every((c) => node.credentials.includes(c.id));
    }
    has(type, version) {
        return this._directory.nodes().some((n) => n.handlers[type]?.includes(version) ?? false);
    }
    route(step, _context) {
        const { self } = this._directory;
        const listed = this._directory.nodes();
        const nodes = step.local && !listed.some((n) => n.id === self) ?
            [...listed, { id: self, handlers: { [step.type]: [step.typeVersion] }, credentials: step.credentials.map((c) => c.id), labels: {}, load: 0 }] :
            listed;
        const capable = nodes.filter((n) => PlacementRouter.capable(n, step));
        const selfCapable = capable.some((n) => n.id === self);
        const placement = step.placement ?? { mode: PlacementMode['prefer-local'] };
        const to = (node, reason) => {
            if (node === undefined) {
                return { target: 'none', reason: reason };
            }
            return node.id === self ? LOCAL : { target: 'node', node: node.id };
        };
        const leastLoaded = (list) => {
            let best;
            for (const node of list) {
                if (best === undefined || node.load < best.load || (node.load === best.load && node.id === self)) {
                    best = node;
                }
            }
            return best;
        };
        const what = `${step.type} v${step.typeVersion}${step.credentials.length > 0 ? ` with credentials ${step.credentials.map((c) => c.id).join(', ')}` : ''}`;
        switch (placement.mode) {
            case PlacementMode['local-only']:
                return selfCapable ? LOCAL : { target: 'none', reason: `this node can not run ${what} (local-only)` };
            case PlacementMode['least-loaded']:
                return to(leastLoaded(capable), `no node can run ${what}`);
            case PlacementMode.any:
                return selfCapable ? LOCAL : to(capable[0], `no node can run ${what}`);
            case PlacementMode.pinned:
                return to(capable.find((n) => n.id === placement.node), `node "${placement.node ?? ''}" can not run ${what}`);
            case PlacementMode.label: {
                const labels = Object.entries(placement.labels ?? {});
                return to(leastLoaded(capable.filter((n) => labels.every(([k, v]) => n.labels[k] === v))), `no node with labels ${labels.map(([k, v]) => `${k}=${v}`).join(', ')} can run ${what}`);
            }
            default:
                return selfCapable ? LOCAL : to(leastLoaded(capable), `no node can run ${what}`);
        }
    }
}
//# sourceMappingURL=PlacementRouter.js.map