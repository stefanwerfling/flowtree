// New: errors of the token runtime
import {Exception} from '../Core/Exception.js';

/**
 * RuntimeException - misuse of the runtime (unknown workflow, async handler in runSync, ...).
 * Entry errors never throw (Q4), unless RunOptions.throwOnError is set (code STEP_ERROR, cause = the entry error).
 */
export class RuntimeException extends Exception {

    public static readonly UNKNOWN_WORKFLOW = 1;
    public static readonly ASYNC_HANDLER = 2;
    public static readonly ALREADY_RUNNING = 3;
    public static readonly UNKNOWN_TOKEN = 4;
    public static readonly UNKNOWN_ENTRY = 5;
    public static readonly HASH_MISMATCH = 6;
    public static readonly UNKNOWN_HANDLER = 7;
    public static readonly STEP_ERROR = 8;

}