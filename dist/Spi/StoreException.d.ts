import { Exception } from '../Core/Exception.js';
export declare class StoreException extends Exception {
    static readonly CONFLICT = 1;
    static readonly NOT_FOUND = 2;
}
