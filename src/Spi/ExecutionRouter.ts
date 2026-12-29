// New: routing SPI (where a step runs)
import type {CredentialRef, PlacementHint} from '../Schemas/index.js';

/**
 * Static info of a step for the router (precomputed per compiled entry).
 */
export type StepInfo = {
    readonly workflow: string;
    readonly entry: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly credentials: readonly CredentialRef[];
    readonly placement: PlacementHint | null;

    /**
     * A handler of this type + version is registered on this node.
     */
    readonly local: boolean;
};

/**
 * Per-step context of the router.
 */
export type RouteContext = {
    readonly process: string;
    readonly tenant: string | null;
};

/**
 * Router decision: run here, on another node (RemoteExecutor), or nowhere (stop node-missing).
 */
export type RouteDecision = {target: 'local';} | {target: 'node'; node: string;} | {target: 'none'; reason: string;};

/**
 * Router, called per step — must be cheap.
 */
export type ExecutionRouter = {
    route(step: StepInfo, context: RouteContext): RouteDecision;
};

/**
 * Index of entry types available somewhere (remote nodes), used by the compiler.
 */
export type CapabilityIndex = {
    has(type: string, version: number): boolean;
};

/**
 * Node in a NodeDirectory.
 */
export type NodeInfo = {
    readonly id: string;

    /**
     * Type name -> handler versions.
     */
    readonly handlers: Readonly<Record<string, readonly number[]>>;

    /**
     * Credential ids in the vault of the node.
     */
    readonly credentials: readonly string[];
    readonly labels: Readonly<Record<string, string>>;

    /**
     * Load 0..1.
     */
    readonly load: number;
    readonly draining?: boolean;
};

/**
 * Known nodes (flowtree-node: fed by the federation registry, NodeHello / NodeHeartbeat).
 */
export type NodeDirectory = {

    /**
     * Id of this node.
     */
    readonly self: string;
    nodes(): readonly NodeInfo[];
};