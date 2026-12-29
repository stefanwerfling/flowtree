import { AsyncLocalStorage } from 'node:async_hooks';
export class ProcessContext {
    static _storage = new AsyncLocalStorage();
    static run(process, fn) {
        return ProcessContext._storage.run(process, fn);
    }
    static current() {
        return ProcessContext._storage.getStore() ?? null;
    }
}
//# sourceMappingURL=ProcessContext.js.map