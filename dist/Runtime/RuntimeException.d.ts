import { Exception } from '../Core/Exception.js';
export declare class RuntimeException extends Exception {
    static readonly UNKNOWN_WORKFLOW = 1;
    static readonly ASYNC_HANDLER = 2;
    static readonly ALREADY_RUNNING = 3;
    static readonly UNKNOWN_TOKEN = 4;
    static readonly UNKNOWN_ENTRY = 5;
    static readonly HASH_MISMATCH = 6;
    static readonly UNKNOWN_HANDLER = 7;
    static readonly STEP_ERROR = 8;
}
