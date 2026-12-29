import type { EntryExecuteResult, EntryParams } from '../Entry/IEntry.js';
import { Condition } from '../Entry/Types/Condition.js';
export declare class Equal extends Condition {
    static readonly LINK_TRUE = "true";
    static readonly LINK_FALSE = "false";
    static readonly PARAM_CHECK_FIELD = "checkField";
    static readonly PARAM_CHECK_VALUE = "checkValue";
    constructor(id?: string | null, checkField?: string | null, checkValue?: string | null);
    setCheckField(field: string): void;
    getCheckField(): string;
    setCheckValue(value: string): void;
    getCheckValue(): string;
    execute(params: EntryParams): EntryExecuteResult;
    acceptLinks(): string[];
}
