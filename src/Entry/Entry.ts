// Ported from PHP: Workflow/Entry/Entry.php
import {
    type IExportJson,
    type IImportJson,
    Logger,
    Time,
    Utils
} from '../Core/index.js';
import {ProcessGlobalData} from '../Process/ProcessGlobalData.js';
import {WorkflowManager} from '../WorkflowManager.js';
import {WorkflowImportIds} from '../WorkflowImportIds.js';
import {EntryExceptionNext} from './EntryExceptionNext.js';
import type {EntryLinkData} from './EntryLink.js';
import {EntryLinkList} from './EntryLinkList.js';
import type {EntryParamData} from './EntryParam.js';
import {EntryParamList} from './EntryParamList.js';
import {EntryTypeRegistry} from './EntryTypeRegistry.js';
import type {EntryExecuteResult, EntryParams, IEntry} from './IEntry.js';

/**
 * JSON form of an entry.
 */
export type EntryData = {
    id: string;
    class: string;
    groupid: string | null;
    description: string;
    params: EntryParamData[];
    links: EntryLinkData[];
    // new: condition timeout (Unix seconds), only written when set
    timeout?: number;
};

/**
 * Entry - node of a workflow graph.
 *
 * Execution model: execute(params) calls _setStart(params) (bookkeeping, max-execution guard, timeout),
 * does its work, resolves the next entry by link name, calls _setEnd() and then executes the next entry.
 * An entry that does not continue leaves the process waiting; the next Process.execute() resumes at it.
 */
export abstract class Entry implements IEntry, IExportJson<EntryData>, IImportJson<EntryData> {

    public static readonly STATUS_NONE = 0;
    public static readonly STATUS_RUN = 1;
    public static readonly STATUS_WAIT = 2;
    public static readonly STATUS_END = 3;

    public static readonly TYPE_ACTION = 'action';
    public static readonly TYPE_CONDITION = 'condition';
    public static readonly TYPE_START = 'start';
    public static readonly TYPE_END = 'end';
    public static readonly TYPE_CONNECTOR = 'connector';
    public static readonly TYPE_INCLUDE = 'include';
    public static readonly TYPE_TRIGGER = 'trigger';

    /**
     * Link timeout - basic link.
     */
    public static readonly LINK_TIMEOUT = 'timeout';

    /**
     * Id.
     */
    protected _id: string;

    /**
     * Status.
     */
    protected _status: number = Entry.STATUS_NONE;

    /**
     * Type (set by the subclasses).
     */
    protected _type: string = '';

    /**
     * Time begin to work (seconds, float).
     */
    protected _time_begin: number | null = null;

    /**
     * Time end to work (seconds, float).
     */
    protected _time_end: number | null = null;

    /**
     * Timeout (conditions only).
     */
    protected _timeout: Time | null = null;

    /**
     * Links to other entries.
     */
    protected _links: EntryLinkList = new EntryLinkList();

    /**
     * Group entry id (= id of the start entry of the group).
     */
    protected _group_entry_id: string | null = null;

    /**
     * Description of the return param fields for the next entry.
     */
    protected _returnFields: Record<string, string> = {
        id: 'Id of parent Entry (string)',
        debug: 'Is debug enable (boolean 0=no,1=yes)'
    };

    /**
     * Description.
     */
    protected _description: string = '';

    /**
     * Source class (registered type name) from the import.
     */
    protected _sourceClass: string = '';

    /**
     * Params.
     */
    protected _params: EntryParamList = new EntryParamList();

    /**
     * Constructor.
     * @param {string|null} id default a new UUID
     */
    public constructor(id: string | null = null) {
        this._id = id === null || id === '' ? Utils.getPHPUuid() : id;
    }

    /**
     * Execute the entry (override).
     * @param {EntryParams} params
     * @returns {EntryExecuteResult}
     */
    public abstract execute(params: EntryParams): EntryExecuteResult;

    /**
     * Logger "<Class>" -> "Factory".
     * @returns {Logger}
     */
    protected _getLogger(): Logger {
        return Logger.getChildLogger(this.constructor.name);
    }

    /**
     * Current time in seconds (float, PHP microtime(true)).
     * @returns {number}
     */
    protected static _microtime(): number {
        return (performance.timeOrigin + performance.now()) / 1000;
    }

    public getId(): string {
        return this._id;
    }

    public getGroupEntryId(): string | null {
        return this._group_entry_id;
    }

    public setGroupEntryId(id: string | null): void {
        this._group_entry_id = id;
    }

    public getStatus(): number {
        return this._status;
    }

    public getType(): string {
        return this._type;
    }

    public getParamList(): EntryParamList {
        return this._params;
    }

    /**
     * Link to the next entry.
     * @param {string} value link name
     * @param {string|Entry} objectId entry or entry id
     */
    public addLink(value: string, objectId: string | Entry): void {
        this._links.addLinkTo(value, objectId);
    }

    /**
     * Links as name -> entry id.
     * @returns {Record<string, string>}
     */
    public getLinks(): Record<string, string> {
        return this._links.getLinksArray();
    }

    /**
     * Linked entry by link name.
     * @param {string} value
     * @returns {Entry|null}
     */
    public getLinkObject(value: string): Entry | null {
        return this._links.getEntryByLink(value);
    }

    public getLinkList(): EntryLinkList {
        return this._links;
    }

    public getReturnFields(): Record<string, string> {
        return this._returnFields;
    }

    public getTimeBegin(): number | null {
        return this._time_begin;
    }

    public getTimeEnd(): number | null {
        return this._time_end;
    }

    /**
     * Timeout (conditions only, new setter: the PHP original had none).
     * @param {Time|null} timeout
     */
    public setTimeout(timeout: Time | null): void {
        this._timeout = timeout;
    }

    public getTimeout(): Time | null {
        return this._timeout;
    }

    /**
     * Global data of the active process; fills it from params.global when it is empty.
     * @param {EntryParams} params
     * @returns {ProcessGlobalData|null}
     */
    protected _loadGlobalData(params: EntryParams): ProcessGlobalData | null {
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

    /**
     * Set the entry to started.
     * @param {EntryParams} params
     * @returns {boolean} false: do not continue (max execute count reached)
     * @throws {EntryExceptionNext} a condition whose timeout passed continues with its timeout link
     */
    protected _setStart(params: EntryParams): boolean {
        this._status = Entry.STATUS_RUN;
        this._time_begin = Entry._microtime();

        const process = WorkflowManager.getInstance().getActivProcess();
        let gdata = this._loadGlobalData(params);

        if (process !== null && gdata !== null) {
            const cpToParam = gdata.getSetCpToParam();

            if (cpToParam === null || cpToParam === undefined) {
                process.setCurrentWorkflowEntry(this);
            } else {
                this._getLogger().info(`_setStart: set current entry to global: ${String(cpToParam)}`);

                // by include entry set current entry in global
                const tcp = gdata.getCp();
                const cp: Record<string, unknown> = typeof tcp === 'object' && tcp !== null ? {...tcp} : {};

                cp[String(cpToParam)] = this.getId();
                gdata.setCp(cp);
            }
        }

        if (gdata === null) {
            gdata = new ProcessGlobalData();
            this._getLogger().severe('_setStart: global data is empty, current process isn`t set!');
        }

        // time work begin
        if (gdata.getTimeWorkBegin() === null) {
            gdata.setTimeWorkBegin(Time.time());
        }

        // check max entry execute
        const globalEntryCount = gdata.getEntryExecuteCount();

        if (globalEntryCount >= gdata.getEntryExecuteMax()) {
            this._getLogger().severe(`max entry execute to catch: ${globalEntryCount}`);
            return false;
        }

        // check timeout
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

    /**
     * Set the entry to ended.
     * @param {EntryParams|null} params when given (and saveParams), stored in the process param list (with the global data)
     * @param {boolean} saveParams
     */
    protected _setEnd(params: EntryParams | null = null, saveParams: boolean = true): void {
        this._status = Entry.STATUS_END;
        this._time_end = Entry._microtime();

        const process = WorkflowManager.getInstance().getActivProcess();
        let gdata: ProcessGlobalData;

        if (process === null) {
            gdata = new ProcessGlobalData();
            this._getLogger().severe('_setEnd: global data is empty, current process isn`t set!');
        } else {
            gdata = process.getGlobalData();
        }

        // update global time
        gdata.setTimeWork(gdata.getTimeWork() + (this.getTimeWork() ?? 0));

        // update execute entry count
        gdata.setEntryExecuteCount(gdata.getEntryExecuteCount() + 1);

        // set end date
        if (this.getType() === Entry.TYPE_END) {
            gdata.setTimeWorkEnd(Time.time());
        }

        // params set
        if (saveParams && params !== null && process !== null) {
            const tparams: EntryParams = {...params};

            tparams[ProcessGlobalData.PARAM_GLOBAL] = {...gdata.getData()};
            process.getParamList().clearAndUpdate(tparams);
        }
    }

    /**
     * Execute the next entry (null: stop here) - helper for the continuation of execute().
     * @param {Entry|null} entry
     * @param {EntryParams} params
     * @returns {EntryExecuteResult}
     */
    protected _executeNext(entry: Entry | null, params: EntryParams): EntryExecuteResult {
        if (entry === null) {
            return undefined;
        }

        return entry.execute(params);
    }

    /**
     * Work time in seconds by status, null if not started.
     * @returns {number|null}
     */
    public getTimeWork(): number | null {
        const begin = this._time_begin ?? 0;

        if (this._status === Entry.STATUS_END) {
            return (this._time_end ?? begin) - begin;
        }

        if (this._status === Entry.STATUS_RUN || this._status === Entry.STATUS_WAIT) {
            return Entry._microtime() - begin;
        }

        return null;
    }

    public setDescription(text: string): void {
        this._description = text;
    }

    public getDescription(): string {
        return this._description;
    }

    /**
     * Create an entry of another registered type with the data of this one.
     * @param {string} toClass registered type name
     * @returns {Entry|null}
     */
    public cast(toClass: string): Entry | null {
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

    /**
     * Registered type name of this class (falls back to the JS class name).
     * @returns {string}
     */
    public getClassName(): string {
        return EntryTypeRegistry.getName(this.constructor as abstract new () => unknown) ?? this.constructor.name;
    }

    /**
     * Source class (type name) from the data, default the own type name.
     * @returns {string}
     */
    public getSourceClass(): string {
        if (this._sourceClass === '') {
            this._sourceClass = this.getClassName();
        }

        return this._sourceClass;
    }

    /**
     * This entry as an instance of its source class.
     * @returns {Entry|null}
     */
    public getOriginalSourceObject(): Entry | null {
        if (this.getSourceClass() === this.getClassName() || EntryTypeRegistry.resolveName(this.getSourceClass()) === this.getClassName()) {
            return this;
        }

        return this.cast(this.getSourceClass());
    }

    /**
     * Accepted link names (empty = any).
     * @returns {string[]}
     */
    public acceptLinks(): string[] {
        return [];
    }

    public toJson(): EntryData {
        const data: EntryData = {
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

    public fromJson(data: EntryData): void {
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