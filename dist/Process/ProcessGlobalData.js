import { ProcessParamList } from './ProcessParamList.js';
export class ProcessGlobalData {
    static PARAM_GLOBAL = 'global';
    static VAR_TIME_WORK = 'time_work';
    static VAR_TIME_WORK_BEGIN = 'time_work_begin';
    static VAR_TIME_WORK_END = 'time_work_end';
    static VAR_ENTRY_EXECUTE_COUNT = 'entry_execute_count';
    static VAR_ENTRY_EXECUTE_MAX = 'entry_execute_max';
    static VAR_SET_CP_TO_PARAM = 'set_current_process_to_param';
    static VAR_CP = 'current_process';
    static VALUE_ENTRY_EXECUTE_MAX = 250;
    _data = {};
    constructor(data = null) {
        if (data === null) {
            return;
        }
        if (data instanceof ProcessParamList) {
            const value = data.getParam(ProcessGlobalData.PARAM_GLOBAL)?.getValue();
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                this._data = { ...value };
            }
        }
        else {
            this._data = { ...data };
        }
    }
    getData() {
        return this._data;
    }
    set(key, value) {
        this._data[key] = value;
    }
    get(key) {
        return this._data[key] ?? null;
    }
    reset() {
        this._data = {};
    }
    _getNumber(key) {
        const value = Number(this.get(key) ?? 0);
        return Number.isFinite(value) ? value : 0;
    }
    setTimeWorkBegin(value) {
        this.set(ProcessGlobalData.VAR_TIME_WORK_BEGIN, value);
    }
    getTimeWorkBegin() {
        const value = this.get(ProcessGlobalData.VAR_TIME_WORK_BEGIN);
        return value === null ? null : Number(value);
    }
    setEntryExecuteCount(value) {
        this.set(ProcessGlobalData.VAR_ENTRY_EXECUTE_COUNT, value);
    }
    getEntryExecuteCount() {
        return this._getNumber(ProcessGlobalData.VAR_ENTRY_EXECUTE_COUNT);
    }
    setEntryExecuteMax(value) {
        this.set(ProcessGlobalData.VAR_ENTRY_EXECUTE_MAX, value);
    }
    getEntryExecuteMax() {
        const value = this.get(ProcessGlobalData.VAR_ENTRY_EXECUTE_MAX);
        return value === null ? ProcessGlobalData.VALUE_ENTRY_EXECUTE_MAX : Number(value);
    }
    getTimeWork() {
        return this._getNumber(ProcessGlobalData.VAR_TIME_WORK);
    }
    setTimeWork(value) {
        this.set(ProcessGlobalData.VAR_TIME_WORK, value);
    }
    setTimeWorkEnd(value) {
        this.set(ProcessGlobalData.VAR_TIME_WORK_END, value);
    }
    getTimeWorkEnd() {
        const value = this.get(ProcessGlobalData.VAR_TIME_WORK_END);
        return value === null ? null : Number(value);
    }
    getSetCpToParam() {
        return this.get(ProcessGlobalData.VAR_SET_CP_TO_PARAM);
    }
    setSetCpToParam(value) {
        this.set(ProcessGlobalData.VAR_SET_CP_TO_PARAM, value);
    }
    getCp() {
        const value = this.get(ProcessGlobalData.VAR_CP);
        return typeof value === 'object' && value !== null ? value : null;
    }
    setCp(value) {
        this.set(ProcessGlobalData.VAR_CP, value);
    }
}
//# sourceMappingURL=ProcessGlobalData.js.map