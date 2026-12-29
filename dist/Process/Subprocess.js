import { Process } from './Process.js';
export class Subprocess extends Process {
    _parentProcessId = null;
    setParentProcessId(id) {
        this._parentProcessId = id;
    }
    getParentProcessId() {
        return this._parentProcessId;
    }
}
//# sourceMappingURL=Subprocess.js.map