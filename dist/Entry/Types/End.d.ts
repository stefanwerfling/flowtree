import type { EntryExecuteResult, EntryParams } from '../IEntry.js';
import { Action } from './Action.js';
export declare class End extends Action {
    protected _type: string;
    protected _result: EntryParams;
    execute(params?: EntryParams): EntryExecuteResult;
    getResult(): EntryParams;
}
