import { Logger, Utils } from '../Core/index.js';
import { EntryException } from '../Entry/EntryException.js';
import { EntryExceptionNext } from '../Entry/EntryExceptionNext.js';
import { ProcessContext } from './ProcessContext.js';
import { ProcessGlobalData } from './ProcessGlobalData.js';
import { ProcessInfo } from './ProcessInfo.js';
import { ProcessParamList } from './ProcessParamList.js';
export class Process {
    _global_data;
    _id;
    _params = new ProcessParamList();
    _workflow_start = null;
    _current_workflow_entry = null;
    _workflow_end = null;
    _processinfo = new ProcessInfo();
    constructor(id = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
        this._getLogger().info(`create instance by id: ${this._id}`);
        this._global_data = new ProcessGlobalData(this._params);
    }
    _getLogger() {
        return Logger.getChildLogger(this.constructor.name);
    }
    getGlobalData() {
        return this._global_data;
    }
    getId() {
        return this._id;
    }
    getParamList() {
        return this._params;
    }
    setWorkflowStart(start) {
        this._workflow_start = start;
    }
    getWorkflowStart() {
        return this._workflow_start;
    }
    setCurrentWorkflowEntry(entry) {
        this._current_workflow_entry = entry;
    }
    getCurrentWorkflowEntry() {
        return this._current_workflow_entry;
    }
    isEnd() {
        return this._workflow_end !== null;
    }
    isWorked() {
        return !this.isEnd() && this._current_workflow_entry !== null && this._current_workflow_entry !== this._workflow_start;
    }
    setWorkflowEnd(end) {
        this._workflow_end = end;
    }
    getWorkflowEnd() {
        return this._workflow_end;
    }
    getProcessInfo() {
        return this._processinfo;
    }
    _getRunParams(params) {
        const rparams = { ...params };
        for (const tparam of this._params.getParams()) {
            rparams[tparam.getName()] = tparam.getValue();
        }
        return rparams;
    }
    _getRunEntry() {
        this._getLogger().info(`execute cronjob by id: ${this._id}`);
        if (this.isEnd()) {
            this._getLogger().info(`cronjob is end by id: ${this._id}`);
            return false;
        }
        return this.getCurrentWorkflowEntry() ?? this.getWorkflowStart();
    }
    _beginRun() {
        this._global_data.reset();
        this._getLogger().info(`cronjob execute entry by id: ${this._id}`);
    }
    _endRun() {
        this._processinfo.setEnd();
        this._getLogger().info(`cronjob execute end by id: ${this._id} cpu-usage: ${this._processinfo.getCpuUsage()}`);
    }
    execute(params = {}) {
        const start = this._getRunEntry();
        if (start === false) {
            return false;
        }
        if (start === null) {
            return true;
        }
        ProcessContext.run(this, () => {
            this._beginRun();
            let workflowEntry = start;
            let tparams = this._getRunParams(params);
            for (;;) {
                try {
                    const result = workflowEntry.execute(tparams);
                    if (result instanceof Promise) {
                        result.catch((e) => {
                            this._getLogger().severe(`async entry failed in sync execute: ${String(e)}`);
                        });
                        EntryException.i(EntryException.ASYNC_ENTRY).addVariable(workflowEntry.getId()).trigger();
                    }
                    break;
                }
                catch (e) {
                    if (!(e instanceof EntryExceptionNext)) {
                        throw e;
                    }
                    workflowEntry = e.getNextEntry();
                    tparams = e.getParams();
                }
            }
        });
        this._endRun();
        return true;
    }
    async executeAsync(params = {}) {
        const start = this._getRunEntry();
        if (start === false) {
            return false;
        }
        if (start === null) {
            return true;
        }
        await ProcessContext.run(this, async () => {
            this._beginRun();
            let workflowEntry = start;
            let tparams = this._getRunParams(params);
            for (;;) {
                try {
                    await workflowEntry.execute(tparams);
                    break;
                }
                catch (e) {
                    if (!(e instanceof EntryExceptionNext)) {
                        throw e;
                    }
                    workflowEntry = e.getNextEntry();
                    tparams = e.getParams();
                }
            }
        });
        this._endRun();
        return true;
    }
}
//# sourceMappingURL=Process.js.map