import type { EntryExecuteResult, EntryParams } from '../IEntry.js';
import { Action } from './Action.js';
export declare class Start extends Action {
    protected _type: string;
    protected _name: string;
    setName(name: string): void;
    getName(): string;
    execute(params?: EntryParams): EntryExecuteResult;
}
