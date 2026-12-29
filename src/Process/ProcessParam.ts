// Ported from PHP: Workflow/Process/ProcessParam.php

/**
 * ProcessParam - stored param of a process (name/value).
 */
export class ProcessParam {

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

    public compare(param: ProcessParam): boolean {
        return param.getName() === this.getName();
    }

}