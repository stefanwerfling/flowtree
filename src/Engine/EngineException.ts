// New: errors of the process engine
import {Exception} from '../Core/Exception.js';

/**
 * EngineException - engine errors.
 */
export class EngineException extends Exception {

    public static readonly UNKNOWN_PROCESS = 1;
    public static readonly UNKNOWN_WORKFLOW = 2;
    public static readonly BUSY = 3;
    public static readonly INVALID = 4;

}