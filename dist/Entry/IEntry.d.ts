export type EntryParams = Record<string, unknown>;
export type EntryExecuteResult = void | Promise<void>;
export interface IEntry {
    execute(params: EntryParams): EntryExecuteResult;
}
