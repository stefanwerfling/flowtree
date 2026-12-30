import { Vts } from 'vts';
export var FormFieldType;
(function (FormFieldType) {
    FormFieldType["text"] = "text";
    FormFieldType["textarea"] = "textarea";
    FormFieldType["number"] = "number";
    FormFieldType["boolean"] = "boolean";
    FormFieldType["date"] = "date";
    FormFieldType["datetime"] = "datetime";
    FormFieldType["select"] = "select";
    FormFieldType["multiselect"] = "multiselect";
    FormFieldType["user"] = "user";
    FormFieldType["info"] = "info";
    FormFieldType["file"] = "file";
})(FormFieldType || (FormFieldType = {}));
export const SchemaFormFieldOption = Vts.object({
    value: Vts.string({ description: 'Value' }),
    label: Vts.string({ description: 'Label' }),
}, {
    description: 'Choice of a select / multiselect field',
});
export const SchemaFormFieldCondition = Vts.object({
    key: Vts.string({ description: 'Key of the other field' }),
    equals: Vts.unknown(),
}, {
    description: 'Field is shown when the value of another field equals',
});
export const SchemaFormField = Vts.object({
    key: Vts.string({ description: 'Key in the values (a.b paths allowed)' }),
    type: Vts.enum(FormFieldType),
    label: Vts.string({ description: 'Label' }),
    help: Vts.optional(Vts.string({ description: 'Help text' })),
    required: Vts.optional(Vts.boolean({ description: 'Value required' })),
    default: Vts.optional(Vts.unknown()),
    options: Vts.optional(Vts.array(SchemaFormFieldOption)),
    min: Vts.optional(Vts.number({ description: 'Min. number, text length or date (Unix ms)' })),
    max: Vts.optional(Vts.number({ description: 'Max. number, text length or date (Unix ms)' })),
    pattern: Vts.optional(Vts.string({ description: 'RegExp source a text must match' })),
    readOnly: Vts.optional(Vts.boolean({ description: 'Shown, not editable: the value is always the default' })),
    visibleIf: Vts.optional(SchemaFormFieldCondition),
}, {
    description: 'Field of a task form',
});
export const SchemaFormSpec = Vts.object({
    fields: Vts.array(SchemaFormField),
}, {
    description: 'Form of a user task or start entry',
});
//# sourceMappingURL=Form.js.map