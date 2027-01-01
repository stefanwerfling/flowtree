import { type Limits } from './Limits.js';
export declare class RuntimeLimits {
    static merge(...parts: (Partial<Limits> | undefined)[]): Limits;
}
