import { Vts } from 'vts';
export var ParamType;
(function (ParamType) {
    ParamType["string"] = "string";
    ParamType["number"] = "number";
    ParamType["boolean"] = "boolean";
    ParamType["date"] = "date";
    ParamType["object"] = "object";
    ParamType["array"] = "array";
    ParamType["unknown"] = "unknown";
})(ParamType || (ParamType = {}));
export var ConfigWidget;
(function (ConfigWidget) {
    ConfigWidget["path"] = "path";
    ConfigWidget["paths"] = "paths";
    ConfigWidget["template"] = "template";
    ConfigWidget["templateText"] = "templateText";
    ConfigWidget["seconds"] = "seconds";
    ConfigWidget["milliseconds"] = "milliseconds";
    ConfigWidget["timestampMs"] = "timestampMs";
    ConfigWidget["valueMap"] = "valueMap";
    ConfigWidget["copyMap"] = "copyMap";
    ConfigWidget["renameMap"] = "renameMap";
})(ConfigWidget || (ConfigWidget = {}));
export const SchemaParamSpec = Vts.object({
    path: Vts.string({ description: 'Param path, e.g. order.total' }),
    type: Vts.enum(ParamType),
    label: Vts.optional(Vts.string({ description: 'Label (e.g. the form field label)' })),
    description: Vts.optional(Vts.string({ description: 'Description' })),
    source: Vts.optional(Vts.string({ description: 'Entry id that sets the param' })),
    partial: Vts.optional(Vts.boolean({ description: 'Not set on every path to the entry' })),
}, {
    description: 'A param known at design time (output of an entry, start or task form)',
});
export const SchemaConfigFieldHint = Vts.object({
    path: Vts.string({ description: 'Config path, e.g. field or due.at' }),
    widget: Vts.enum(ConfigWidget),
}, {
    description: 'UI hint of a config field of an entry type (value pickers instead of free text)',
});
//# sourceMappingURL=Params.js.map