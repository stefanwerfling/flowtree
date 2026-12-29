import { EList } from '../Core/index.js';
export class ProcessList extends EList {
    addProcess(process) {
        this._storage.addElement(process);
    }
    removeProcess(process) {
        return this._storage.removeElement(process);
    }
    getProcesses() {
        return this._storage.getElements();
    }
    getProcessById(id) {
        return this.getProcesses().find((process) => process.getId() === id) ?? null;
    }
    getActivProcesses() {
        return this.getProcesses().filter((process) => !process.isEnd());
    }
}
//# sourceMappingURL=ProcessList.js.map