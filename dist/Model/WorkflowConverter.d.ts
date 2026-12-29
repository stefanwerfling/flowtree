import { EntryDefinition, EntryLinkV1, EntryV1, WorkflowDefinition, WorkflowV1 } from '../Schemas/index.js';
export type EntryUiTextKey = 'color' | 'border' | 'connector' | 'icon';
export type FromV1Options = {
    version?: number;
    name?: string;
};
export declare class WorkflowConverter {
    static readonly V1_UI_PARAMS: Readonly<Record<string, EntryUiTextKey>>;
    static readonly V1_META_PARAMS: readonly string[];
    static readonly V1_META_ATTRIBUTES: readonly ["version", "start_type", "end_status", "parent_id", "use_as_entry"];
    static assertV1(data: unknown): WorkflowV1;
    static fromV1(data: unknown, options?: FromV1Options): WorkflowDefinition;
    static toV1(def: WorkflowDefinition): WorkflowV1;
    protected static _entryFromV1(e: EntryV1): EntryDefinition;
    protected static _entryToV1(entry: EntryDefinition, groupId: string, links: EntryLinkV1[]): EntryV1;
}
