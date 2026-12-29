import type { CapabilityIndex, ExecutionRouter, NodeDirectory, NodeInfo, RouteContext, RouteDecision, StepInfo } from './ExecutionRouter.js';
export declare class PlacementRouter implements ExecutionRouter, CapabilityIndex {
    protected _directory: NodeDirectory;
    constructor(directory: NodeDirectory);
    static capable(node: NodeInfo, step: StepInfo): boolean;
    has(type: string, version: number): boolean;
    route(step: StepInfo, _context: RouteContext): RouteDecision;
}
