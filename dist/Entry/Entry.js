import { Logger, Time, Utils } from '../Core/index.js';
import { ProcessGlobalData } from '../Process/ProcessGlobalData.js';
import { WorkflowManager } from '../WorkflowManager.js';
import { WorkflowImportIds } from '../WorkflowImportIds.js';
import { EntryExceptionNext } from './EntryExceptionNext.js';
import { EntryLinkList } from './EntryLinkList.js';
import { EntryParamList } from './EntryParamList.js';
import { EntryTypeRegistry } from './EntryTypeRegistry.js';
export class Entry {
    static STATUS_NONE = 0;
    static STATUS_RUN = 1;
    static STATUS_WAIT = 2;
    static STATUS_END = 3;
    static TYPE_ACTION = 'action';
    static TYPE_CONDITION = 'condition';
    static TYPE_START = 'start';
    static TYPE_END = 'end';
    static TYPE_CONNECTOR = 'connector';
    static TYPE_INCLUDE = 'include';
    static TYPE_TRIGGER = 'trigger';
    static LINK_TIMEOUT = 'timeout';
    _id;
    _status = Entry.STATUS_NONE;
    _type = '';
    _time_begin = null;
    _time_end = null;
    _timeout = null;
    _links = new EntryLinkList();
    _group_entry_id = null;
    _returnFields = {
        id: 'Id of parent Entry (string)',
        debug: 'Is debug enable (boolean 0=no,1=yes)'
    };
    _description = '';
    _sourceClass = '';
    _params = new EntryParamList();
    constructor(id = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
    }
    _getLogger() {
        return Logger.getChildLogger(this.constructor.name);
    }
    static _microtime() {
        return (performance.timeOrigin + performance.now()) / 1000;
    }
    getId() {
        return this._id;
    }
    getGroupEntryId() {
        return this._group_entry_id;
    }
    setGroupEntryId(id) {
        this._group_entry_id = id;
    }
    getStatus() {
        return this._status;
    }
    getType() {
        return this._type;
    }
    getParamList() {
        return this._params;
    }
    addLink(value, objectId) {
        this._links.addLinkTo(value, objectId);
    }
    getLinks() {
        return this._links.getLinksArray();
    }
    getLinkObject(value) {
        return this._links.getEntryByLink(value);
    }
    getLinkList() {
        return this._links;
    }
    getReturnFields() {
        return this._returnFields;
    }
    getTimeBegin() {
        return this._time_begin;
    }
    getTimeEnd() {
        return this._time_end;
    }
    setTimeout(timeout) {
        this._timeout = timeout;
    }
    getTimeout() {
        return this._timeout;
    }
    _loadGlobalData(params) {
        const process = WorkflowManager.getInstance().getActivProcess();
        if (process === null) {
            return null;
        }
        const gdata = process.getGlobalData();
        const data = params[ProcessGlobalData.PARAM_GLOBAL];
        if (Object.keys(gdata.getData()).length === 0 && typeof data === 'object' && data !== null) {
            for (const [key, value] of Object.entries(data)) {
                gdata.set(key, value);
            }
        }
        return gdata;
    }
    _setStart(params) {
        this._status = Entry.STATUS_RUN;
        this._time_begin = Entry._microtime();
        const process = WorkflowManager.getInstance().getActivProcess();
        let gdata = this._loadGlobalData(params);
        if (process !== null && gdata !== null) {
            const cpToParam = gdata.getSetCpToParam();
            if (cpToParam === null || cpToParam === undefined) {
                process.setCurrentWorkflowEntry(this);
            }
            else {
                this._getLogger().info(`_setStart: set current entry to global: ${String(cpToParam)}`);
                const tcp = gdata.getCp();
                const cp = typeof tcp === 'object' && tcp !== null ? { ...tcp } : {};
                cp[String(cpToParam)] = this.getId();
                gdata.setCp(cp);
            }
        }
        if (gdata === null) {
            gdata = new ProcessGlobalData();
            this._getLogger().severe('_setStart: global data is empty, current process isn`t set!');
        }
        if (gdata.getTimeWorkBegin() === null) {
            gdata.setTimeWorkBegin(Time.time());
        }
        const globalEntryCount = gdata.getEntryExecuteCount();
        if (globalEntryCount >= gdata.getEntryExecuteMax()) {
            this._getLogger().severe(`max entry execute to catch: ${globalEntryCount}`);
            return false;
        }
        if (this.getType() === Entry.TYPE_CONDITION && this._timeout !== null) {
            if (Time.time() > this._timeout.getTimeStamp()) {
                const link = this.getLinkObject(Entry.LINK_TIMEOUT);
                if (link !== null) {
                    this._setEnd();
                    EntryExceptionNext.create(link, params).trigger();
                }
            }
        }
        return true;
    }
    _setEnd(params = null, saveParams = true) {
        this._status = Entry.STATUS_END;
        this._time_end = Entry._microtime();
        const process = WorkflowManager.getInstance().getActivProcess();
        let gdata;
        if (process === null) {
            gdata = new ProcessGlobalData();
            this._getLogger().severe('_setEnd: global data is empty, current process isn`t set!');
        }
        else {
            gdata = process.getGlobalData();
        }
        gdata.setTimeWork(gdata.getTimeWork() + (this.getTimeWork() ?? 0));
        gdata.setEntryExecuteCount(gdata.getEntryExecuteCount() + 1);
        if (this.getType() === Entry.TYPE_END) {
            gdata.setTimeWorkEnd(Time.time());
        }
        if (saveParams && params !== null && process !== null) {
            const tparams = { ...params };
            tparams[ProcessGlobalData.PARAM_GLOBAL] = { ...gdata.getData() };
            process.getParamList().clearAndUpdate(tparams);
        }
    }
    _executeNext(entry, params) {
        if (entry === null) {
            return undefined;
        }
        return entry.execute(params);
    }
    getTimeWork() {
        const begin = this._time_begin ?? 0;
        if (this._status === Entry.STATUS_END) {
            return (this._time_end ?? begin) - begin;
        }
        if (this._status === Entry.STATUS_RUN || this._status === Entry.STATUS_WAIT) {
            return Entry._microtime() - begin;
        }
        return null;
    }
    setDescription(text) {
        this._description = text;
    }
    getDescription() {
        return this._description;
    }
    cast(toClass) {
        const tclass = EntryTypeRegistry.create(toClass);
        if (tclass === null) {
            return null;
        }
        this._getLogger().info(`cast object from: ${this.getClassName()} to: ${toClass}`);
        tclass._id = this._id;
        tclass._description = this._description;
        tclass._links = this._links;
        tclass._status = this._status;
        tclass._time_begin = this._time_begin;
        tclass._time_end = this._time_end;
        tclass._timeout = this._timeout;
        tclass._sourceClass = this.getSourceClass();
        tclass._params = this._params;
        tclass._group_entry_id = this._group_entry_id;
        return tclass;
    }
    getClassName() {
        return EntryTypeRegistry.getName(this.constructor) ?? this.constructor.name;
    }
    getSourceClass() {
        if (this._sourceClass === '') {
            this._sourceClass = this.getClassName();
        }
        return this._sourceClass;
    }
    getOriginalSourceObject() {
        if (this.getSourceClass() === this.getClassName() || EntryTypeRegistry.resolveName(this.getSourceClass()) === this.getClassName()) {
            return this;
        }
        return this.cast(this.getSourceClass());
    }
    acceptLinks() {
        return [];
    }
    toJson() {
        const data = {
            id: this._id,
            class: this.getSourceClass(),
            groupid: this._group_entry_id,
            description: this._description,
            params: this._params.toJson(),
            links: this._links.toJson()
        };
        if (this._timeout !== null) {
            data.timeout = this._timeout.getTimeStamp();
        }
        return data;
    }
    fromJson(data) {
        if (typeof data.id === 'string') {
            WorkflowImportIds.changeNewId(data.id, this._id);
        }
        if (typeof data.class === 'string') {
            this._sourceClass = data.class;
        }
        if (typeof data.description === 'string') {
            this._description = data.description.trim();
        }
        if (typeof data.timeout === 'number') {
            this._timeout = new Time(data.timeout);
        }
        if (Array.isArray(data.params)) {
            this._params.fromJson(data.params);
        }
        if (Array.isArray(data.links)) {
            this._links.fromJson(data.links);
        }
    }
}
//# sourceMappingURL=Entry.js.map