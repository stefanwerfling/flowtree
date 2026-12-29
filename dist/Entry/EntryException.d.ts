import { Exception } from '../Core/index.js';
export declare class EntryException extends Exception {
    static readonly UNKNOWN_CLASS = "Entry can`t create by class: %s";
    static readonly ASYNC_ENTRY = "Entry %s returned a Promise, use Process.executeAsync().";
}
