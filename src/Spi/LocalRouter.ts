// New: router that runs everything on this node
import type {ExecutionRouter, RouteDecision} from './ExecutionRouter.js';

const LOCAL: RouteDecision = {target: 'local'};

/**
 * LocalRouter - every step runs locally (the default without a router).
 */
export class LocalRouter implements ExecutionRouter {

    public route(): RouteDecision {
        return LOCAL;
    }

}