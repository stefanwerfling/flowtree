// New: rule router for a cluster of nodes (placement hints, capabilities, credential affinity, load)
import {type CredentialRef, PlacementMode} from '../Schemas/index.js';
import type {CapabilityIndex, ExecutionRouter, NodeDirectory, NodeInfo, RouteContext, RouteDecision, StepInfo} from './ExecutionRouter.js';

const LOCAL: RouteDecision = {target: 'local'};

/**
 * PlacementRouter - picks a node that can run the step: has the handler type + version, has all referenced credentials
 * (credential affinity: values never leave their vault), is not draining. Then by the placement hint of the entry
 * (default prefer-local):
 * - local-only: this node or none
 * - prefer-local: this node if capable, else the least loaded capable node
 * - least-loaded: the least loaded capable node (this node on a tie)
 * - any: this node if capable, else the first capable node
 * - pinned: exactly the given node
 * - label: the least loaded capable node with all given labels
 *
 * This node does not need to be in the directory: unlisted, it can run every step with a local handler (load 0,
 * credentials are then checked by its vault at run time). Typical for a single node with a WorkerPool.
 */
export class PlacementRouter implements ExecutionRouter, CapabilityIndex {

    protected _directory: NodeDirectory;

    /**
     * Constructor.
     * @param {NodeDirectory} directory
     */
    public constructor(directory: NodeDirectory) {
        this._directory = directory;
    }

    /**
     * Node can run the step.
     * @param {NodeInfo} node
     * @param {StepInfo} step
     * @returns {boolean}
     */
    public static capable(node: NodeInfo, step: StepInfo): boolean {
        return node.draining !== true &&
            (node.handlers[step.type]?.includes(step.typeVersion) ?? false) &&
            step.credentials.every((c: CredentialRef): boolean => node.credentials.includes(c.id));
    }

    public has(type: string, version: number): boolean {
        return this._directory.nodes().some((n: NodeInfo): boolean => n.handlers[type]?.includes(version) ?? false);
    }

    public route(step: StepInfo, _context: RouteContext): RouteDecision {
        const {self} = this._directory;
        const listed = this._directory.nodes();
        const nodes = step.local && !listed.some((n: NodeInfo): boolean => n.id === self) ?
            [...listed, {id: self, handlers: {[step.type]: [step.typeVersion]}, credentials: step.credentials.map((c: CredentialRef): string => c.id), labels: {}, load: 0}] :
            listed;
        const capable = nodes.filter((n: NodeInfo): boolean => PlacementRouter.capable(n, step));
        const selfCapable = capable.some((n: NodeInfo): boolean => n.id === self);
        const placement = step.placement ?? {mode: PlacementMode['prefer-local']};
        const to = (node: NodeInfo | undefined, reason: string): RouteDecision => {
            if (node === undefined) {
                return {target: 'none', reason: reason};
            }

            return node.id === self ? LOCAL : {target: 'node', node: node.id};
        };
        const leastLoaded = (list: readonly NodeInfo[]): NodeInfo | undefined => {
            let best: NodeInfo | undefined;

            for (const node of list) {
                if (best === undefined || node.load < best.load || (node.load === best.load && node.id === self)) {
                    best = node;
                }
            }

            return best;
        };
        const what = `${step.type} v${step.typeVersion}${step.credentials.length > 0 ? ` with credentials ${step.credentials.map((c: CredentialRef): string => c.id).join(', ')}` : ''}`;

        switch (placement.mode) {
            case PlacementMode['local-only']:
                return selfCapable ? LOCAL : {target: 'none', reason: `this node can not run ${what} (local-only)`};

            case PlacementMode['least-loaded']:
                return to(leastLoaded(capable), `no node can run ${what}`);

            case PlacementMode.any:
                return selfCapable ? LOCAL : to(capable[0], `no node can run ${what}`);

            case PlacementMode.pinned:
                return to(capable.find((n: NodeInfo): boolean => n.id === placement.node), `node "${placement.node ?? ''}" can not run ${what}`);

            case PlacementMode.label: {
                const labels = Object.entries(placement.labels ?? {});

                return to(
                    leastLoaded(capable.filter((n: NodeInfo): boolean => labels.every(([k, v]: [string, string]): boolean => n.labels[k] === v))),
                    `no node with labels ${labels.map(([k, v]: [string, string]): string => `${k}=${v}`).join(', ')} can run ${what}`
                );
            }

            default:
                return selfCapable ? LOCAL : to(leastLoaded(capable), `no node can run ${what}`);
        }
    }

}