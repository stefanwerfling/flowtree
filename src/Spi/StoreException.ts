// New: errors of the process store
import {Exception} from '../Core/Exception.js';

/**
 * StoreException - store errors.
 */
export class StoreException extends Exception {

    /**
     * The stored revision is newer (concurrent change).
     */
    public static readonly CONFLICT = 1;

    public static readonly NOT_FOUND = 2;

}