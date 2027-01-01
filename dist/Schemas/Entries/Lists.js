import { Vts } from 'vts';
import { ConditionMatch, SchemaConditionRule } from './Basic.js';
export var SortDirection;
(function (SortDirection) {
    SortDirection["asc"] = "asc";
    SortDirection["desc"] = "desc";
})(SortDirection || (SortDirection = {}));
export var SortKind;
(function (SortKind) {
    SortKind["auto"] = "auto";
    SortKind["number"] = "number";
    SortKind["text"] = "text";
    SortKind["date"] = "date";
})(SortKind || (SortKind = {}));
export var LimitFrom;
(function (LimitFrom) {
    LimitFrom["first"] = "first";
    LimitFrom["last"] = "last";
})(LimitFrom || (LimitFrom = {}));
export const SchemaSortKey = Vts.object({
    path: Vts.optional(Vts.string({ description: 'Path in the element (empty: the element itself)' })),
    direction: Vts.optional(Vts.enum(SortDirection)),
    kind: Vts.optional(Vts.enum(SortKind)),
}, {
    description: 'A sort key',
});
export const SchemaFilterConfig = Vts.object({
    field: Vts.string({ description: 'Param path of the list' }),
    as: Vts.optional(Vts.string({ description: 'Name of the element in the rules (default item)' })),
    match: Vts.optional(Vts.enum(ConditionMatch)),
    rules: Vts.array(SchemaConditionRule),
    target: Vts.optional(Vts.string({ description: 'Param path of the kept elements (default: the list)' })),
    removed: Vts.optional(Vts.string({ description: 'Param path of the removed elements (default: not kept)' })),
}, {
    description: 'Config of Filter (keeps the elements of a list that match the rules)',
});
export const SchemaSortConfig = Vts.object({
    field: Vts.string({ description: 'Param path of the list' }),
    keys: Vts.optional(Vts.array(SchemaSortKey)),
    target: Vts.optional(Vts.string({ description: 'Param path of the sorted list (default: the list)' })),
}, {
    description: 'Config of Sort (sorts a list)',
});
export const SchemaLimitConfig = Vts.object({
    field: Vts.string({ description: 'Param path of the list' }),
    count: Vts.number({ description: 'Elements kept' }),
    from: Vts.optional(Vts.enum(LimitFrom)),
    target: Vts.optional(Vts.string({ description: 'Param path of the result (default: the list)' })),
}, {
    description: 'Config of Limit (keeps the first or last elements of a list)',
});
export const SchemaUniqueConfig = Vts.object({
    field: Vts.string({ description: 'Param path of the list' }),
    paths: Vts.optional(Vts.array(Vts.string({ description: 'Paths in the element that make it unique (default: the whole element)' }))),
    keepLast: Vts.optional(Vts.boolean({ description: 'Keep the last duplicate instead of the first' })),
    target: Vts.optional(Vts.string({ description: 'Param path of the result (default: the list)' })),
}, {
    description: 'Config of Unique (removes duplicates from a list)',
});
//# sourceMappingURL=Lists.js.map