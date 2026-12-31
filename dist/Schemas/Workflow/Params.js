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
//# sourceMappingURL=Params.js.map