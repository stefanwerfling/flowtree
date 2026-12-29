import { Exception } from '../Core/Exception.js';
export class RuntimeException extends Exception {
    static UNKNOWN_WORKFLOW = 1;
    static ASYNC_HANDLER = 2;
    static ALREADY_RUNNING = 3;
    static UNKNOWN_TOKEN = 4;
    static UNKNOWN_ENTRY = 5;
    static HASH_MISMATCH = 6;
    static UNKNOWN_HANDLER = 7;
    static STEP_ERROR = 8;
}
//# sourceMappingURL=RuntimeException.js.map