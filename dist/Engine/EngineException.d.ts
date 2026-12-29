import { Exception } from '../Core/Exception.js';
export declare class EngineException extends Exception {
    static readonly UNKNOWN_PROCESS = 1;
    static readonly UNKNOWN_WORKFLOW = 2;
    static readonly BUSY = 3;
    static readonly INVALID = 4;
}
