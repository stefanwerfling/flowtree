import { EntryList } from './Entry/EntryList.js';
import { Process } from './Process/Process.js';
import { ProcessContext } from './Process/ProcessContext.js';
import { ProcessList } from './Process/ProcessList.js';
import { Subprocess } from './Process/Subprocess.js';
export class WorkflowManager {
    static _instance = null;
    _list = new EntryList();
    _activProcess = null;
    _processList = new ProcessList();
    static getInstance() {
        WorkflowManager._instance ??= new WorkflowManager();
        return WorkflowManager._instance;
    }
    static setInstance(instance) {
        WorkflowManager._instance = instance;
    }
    getGlobalData(name) {
        return this.getActivProcess()?.getGlobalData().get(name) ?? null;
    }
    setGlobalData(name, value) {
        this.getActivProcess()?.getGlobalData().set(name, value);
    }
    getGlobalDatas() {
        return this.getActivProcess()?.getGlobalData().getData() ?? null;
    }
    resetGlobalDatas() {
        this.getActivProcess()?.getGlobalData().reset();
    }
    getEntryList() {
        return this._list;
    }
    setActivProcess(process) {
        this._activProcess = process;
    }
    getActivProcess() {
        return ProcessContext.current() ?? this._activProcess;
    }
    runWithActivProcess(process, fn) {
        return ProcessContext.run(process, fn);
    }
    createProcess(start) {
        const process = new Process();
        process.setWorkflowStart(start);
        return process;
    }
    createSubProcess(start, process) {
        const subprocess = new Subprocess();
        subprocess.setWorkflowStart(start);
        subprocess.setParentProcessId(process.getId());
        return subprocess;
    }
    getProcessList() {
        return this._processList;
    }
}
//# sourceMappingURL=WorkflowManager.js.map