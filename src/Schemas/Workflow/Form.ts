import {ExtractSchemaResultType, Vts} from 'vts';

/**
 * Enum FormFieldType
 */
export enum FormFieldType {
    'text' = 'text',
    'textarea' = 'textarea',
    'number' = 'number',
    'boolean' = 'boolean',
    'date' = 'date',
    'datetime' = 'datetime',
    'select' = 'select',
    'multiselect' = 'multiselect',
    'user' = 'user',
    'info' = 'info',
    'file' = 'file',
}

/**
 * Schema of FormFieldOption
 * Choice of a select / multiselect field
 */
export const SchemaFormFieldOption = Vts.object({
    value: Vts.string({description: 'Value'}),
    label: Vts.string({description: 'Label'}),
}, {
    description: 'Choice of a select / multiselect field',
});

/**
 * Type of schema FormFieldOption
 */
export type FormFieldOption = ExtractSchemaResultType<typeof SchemaFormFieldOption>;

/**
 * Schema of FormFieldCondition
 * Field is shown when the value of another field equals
 */
export const SchemaFormFieldCondition = Vts.object({
    key: Vts.string({description: 'Key of the other field'}),
    equals: Vts.unknown(),
}, {
    description: 'Field is shown when the value of another field equals',
});

/**
 * Type of schema FormFieldCondition
 */
export type FormFieldCondition = ExtractSchemaResultType<typeof SchemaFormFieldCondition>;

/**
 * Schema of FormField
 * Field of a task form
 */
export const SchemaFormField = Vts.object({
    key: Vts.string({description: 'Key in the values (a.b paths allowed)'}),
    type: Vts.enum(FormFieldType),
    label: Vts.string({description: 'Label'}),
    help: Vts.optional(Vts.string({description: 'Help text'})),
    required: Vts.optional(Vts.boolean({description: 'Value required'})),
    default: Vts.optional(Vts.unknown()),
    options: Vts.optional(Vts.array(SchemaFormFieldOption)),
    min: Vts.optional(Vts.number({description: 'Min. number, text length or date (Unix ms)'})),
    max: Vts.optional(Vts.number({description: 'Max. number, text length or date (Unix ms)'})),
    pattern: Vts.optional(Vts.string({description: 'RegExp source a text must match'})),
    readOnly: Vts.optional(Vts.boolean({description: 'Shown, not editable: the value is always the default'})),
    visibleIf: Vts.optional(SchemaFormFieldCondition),
}, {
    description: 'Field of a task form',
});

/**
 * Type of schema FormField
 */
export type FormField = ExtractSchemaResultType<typeof SchemaFormField>;

/**
 * Schema of FormSpec
 * Form of a user task or start entry
 */
export const SchemaFormSpec = Vts.object({
    fields: Vts.array(SchemaFormField),
}, {
    description: 'Form of a user task or start entry',
});

/**
 * Type of schema FormSpec
 */
export type FormSpec = ExtractSchemaResultType<typeof SchemaFormSpec>;