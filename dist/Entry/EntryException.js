import { Exception } from '../Core/index.js';
export class EntryException extends Exception {
    static UNKNOWN_CLASS = 'Entry can`t create by class: %s';
    static ASYNC_ENTRY = 'Entry %s returned a Promise, use Process.executeAsync().';
}
//# sourceMappingURL=EntryException.js.map