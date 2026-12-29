import {ExtractSchemaResultType, SchemaCompiler, Vts} from 'vts';

/**
 * Schema of EntryParamV1
 * Param of an entry, format 1
 */
export const SchemaEntryParamV1 = Vts.object({
    id: Vts.or([Vts.string(), Vts.null()], {description: 'Param id'}),
    name: Vts.string({description: 'Name'}),
    value: Vts.unknown(),
}, {
    description: 'Param of an entry, format 1',
});

/**
 * Type of schema EntryParamV1
 */
export type EntryParamV1 = ExtractSchemaResultType<typeof SchemaEntryParamV1>;

/**
 * Schema of EntryLinkV1
 * Link of an entry, format 1
 */
export const SchemaEntryLinkV1 = Vts.object({
    id: Vts.string({description: 'Link id'}),
    name: Vts.string({description: 'Link name'}),
    entryid: Vts.string({description: 'Target entry id'}),
}, {
    description: 'Link of an entry, format 1',
});

/**
 * Type of schema EntryLinkV1
 */
export type EntryLinkV1 = ExtractSchemaResultType<typeof SchemaEntryLinkV1>;

/**
 * Schema of EntryV1
 * Entry, format 1 (EntryGroup export); unknown keys are ignored
 */
export const SchemaEntryV1 = Vts.object({
    id: Vts.string({description: 'Entry id'}),
    class: Vts.string({description: 'Entry class or registered type name'}),
    groupid: Vts.or([Vts.string(), Vts.null()], {description: 'Workflow (start entry) id'}),
    description: Vts.string({description: 'Description'}),
    params: Vts.array(SchemaEntryParamV1),
    links: Vts.array(SchemaEntryLinkV1),
    timeout: Vts.optional(Vts.number({description: 'Condition timeout, Unix seconds'})),
    position_x: Vts.optional(Vts.or([Vts.number(), Vts.string()], {description: 'eworkflow editor position x'})),
    position_y: Vts.optional(Vts.or([Vts.number(), Vts.string()], {description: 'eworkflow editor position y'})),
    version: Vts.optional(Vts.string({description: 'eworkflow entry version'})),
    start_type: Vts.optional(Vts.string({description: 'eworkflow start type'})),
    end_status: Vts.optional(Vts.string({description: 'eworkflow end status'})),
    parent_id: Vts.optional(Vts.string({description: 'eworkflow parent id'})),
    use_as_entry: Vts.optional(Vts.boolean({description: 'eworkflow use as entry'})),
}, {
    description: 'Entry, format 1 (EntryGroup export); unknown keys are ignored',
    objectSchema: {
        ignoreAdditionalItems: true
    }
});

/**
 * Type of schema EntryV1
 */
export type EntryV1 = ExtractSchemaResultType<typeof SchemaEntryV1>;

/**
 * Schema of WorkflowV1
 * Workflow (entry group), format 1
 */
export const SchemaWorkflowV1 = SchemaCompiler.prepare(Vts.object({
    id: Vts.or([Vts.string(), Vts.null()], {description: 'Workflow (start entry) id'}),
    count: Vts.number({description: 'Count of entries'}),
    entrys: Vts.array(SchemaEntryV1),
}, {
    description: 'Workflow (entry group), format 1',
}), {arrays: 'index'});

/**
 * Type of schema WorkflowV1
 */
export type WorkflowV1 = ExtractSchemaResultType<typeof SchemaWorkflowV1>;