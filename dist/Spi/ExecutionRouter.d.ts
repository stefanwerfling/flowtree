import type { CredentialRef, PlacementHint } from '../Schemas/index.js';
export type StepInfo = {
    readonly workflow: string;
    readonly entry: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly credentials: readonly CredentialRef[];
    readonly placement: PlacementHint | null;
    readonly local: boolean;
};
export type RouteContext = {
    readonly process: string;
    readonly tenant: string | null;
};
export type RouteDecision = {
    target: 'local';
} | {
    target: 'node';
    node: string;
} | {
    target: 'none';
    reason: string;
};
export type ExecutionRouter = {
    route(step: StepInfo, context: RouteContext): RouteDecision;
};
export type CapabilityIndex = {
    has(type: string, version: number): boolean;
};
export type NodeInfo = {
    readonly id: string;
    readonly handlers: Readonly<Record<string, readonly number[]>>;
    readonly credentials: readonly string[];
    readonly labels: Readonly<Record<string, string>>;
    readonly load: number;
    readonly draining?: boolean;
};
export type NodeDirectory = {
    readonly self: string;
    nodes(): readonly NodeInfo[];
};
