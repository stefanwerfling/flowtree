// Ported from PHP: Workflow/Entry/EntryParam.php
import {
    type IExportJson,
    type IImportJson
} from '../Core/index.js';
import {WorkflowImportIds} from '../WorkflowImportIds.js';

/**
 * JSON form of a param.
 */
export type EntryParamData = {
    id: string | null;
    name: string;
    value: unknown;
};

/**
 * EntryParam - configuration value of an entry (name/value, value may be any JSON value).
 */
export class EntryParam implements IExportJson<EntryParamData>, IImportJson<EntryParamData> {

    /**
     * Id.
     */
    protected _id: string | null = null;

    /**
     * Name.
     */
    protected _name: string = '';

    /**
     * Value.
     */
    protected _value: unknown = '';

    /**
     * Constructor.
     * @param {string|null} id
     */
    public constructor(id: string | null = null) {
        if (id !== null && id !== '') {
            this._id = id;
        }
    }

    public getId(): string | null {
        return this._id;
    }

    public setName(name: string): void {
        this._name = name;
    }

    public getName(): string {
        return this._name;
    }

    public setValue(value: unknown): void {
        this._value = value;
    }

    public getValue(): unknown {
        return this._value;
    }

    /**
     * Same name?
     * @param {EntryParam} param
     * @returns {boolean}
     */
    public compare(param: EntryParam): boolean {
        return param.getName() === this.getName();
    }

    public toJson(): EntryParamData {
        return {
            id: this._id,
            name: this._name,
            value: this._value
        };
    }

    /**
     * Take over an imported id (registers old -> new in the id table).
     * @param {string} id
     */
    protected _importId(id: string): void {
        if (id === '') {
            return;
        }

        this._id = WorkflowImportIds.changeNewId(id, this._id);
    }

    public fromJson(data: EntryParamData): void {
        if (typeof data.id === 'string') {
            this._importId(data.id);
        }

        if (typeof data.name === 'string') {
            this._name = data.name;
        }

        if ('value' in data) {
            this._value = typeof data.value === 'string' ? data.value.trim() : data.value;
        }
    }

}