import type { EntryExecuteResult, EntryParams } from '../Entry/IEntry.js';
import { Action } from '../Entry/Types/Action.js';
export declare class FieldTo extends Action {
    static readonly PARAM_FIELD_TO = "fieldTo";
    constructor(id?: string | null, fieldTo?: Record<string, string> | null);
    setFieldTo(fieldTo: Record<string, string>): void;
    getFieldTo(): Record<string, string>;
    execute(params: EntryParams): EntryExecuteResult;
}
