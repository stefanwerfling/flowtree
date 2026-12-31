import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordUnknown} from './Common.js';
import {SchemaRecordCredentialRef} from './Credential.js';
import {SchemaEntrySettings} from './EntrySettings.js';

/**
 * Schema of EntryUi
 * Editor data of an entry (format 1: position, colors, icon)
 */
export const SchemaEntryUi = Vts.object({
    x: Vts.optional(Vts.number({description: 'Position x in px'})),
    y: Vts.optional(Vts.number({description: 'Position y in px'})),
    color: Vts.optional(Vts.string({description: 'Body color'})),
    border: Vts.optional(Vts.string({description: 'Border color'})),
    connector: Vts.optional(Vts.string({description: 'Color of incoming connections'})),
    icon: Vts.optional(Vts.string({description: 'Icon name'})),
    note: Vts.optional(Vts.string({description: 'Note of the author, shown on the entry'})),
}, {
    description: 'Editor data of an entry (format 1: position, colors, icon)',
});

/**
 * Type of schema EntryUi
 */
export type EntryUi = ExtractSchemaResultType<typeof SchemaEntryUi>;

/**
 * Schema of EntryDefinition
 * An entry (node) of a workflow
 */
export const SchemaEntryDefinition = Vts.object({
    id: Vts.string({description: 'Stable entry id: resume point and edge target'}),
    type: Vts.string({description: 'Registered entry type name'}),
    typeVersion: Vts.number({description: 'Handler version the config was written for (integer >= 1)'}),
    name: Vts.optional(Vts.string({description: 'Label (format 1: description)'})),
    config: SchemaRecordUnknown,
    credentials: Vts.optional(SchemaRecordCredentialRef),
    settings: Vts.optional(SchemaEntrySettings),
    ui: Vts.optional(SchemaEntryUi),
    meta: Vts.optional(SchemaRecordUnknown),
}, {
    description: 'An entry (node) of a workflow',
});

/**
 * Type of schema EntryDefinition
 */
export type EntryDefinition = ExtractSchemaResultType<typeof SchemaEntryDefinition>;