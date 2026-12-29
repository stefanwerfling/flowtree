export declare class WorkflowImportIds {
    protected static _idchanges: Map<string, string>;
    static changeNewId(oldid: string, newid?: string | null): string;
    static getNewId(oldid: string): string | null;
    static resetIdChanges(): void;
}
