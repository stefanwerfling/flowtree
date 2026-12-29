import { Vts } from 'vts';
import { SchemaRecordString } from './Common.js';
export var EntryOnError;
(function (EntryOnError) {
    EntryOnError["stop"] = "stop";
    EntryOnError["port"] = "port";
})(EntryOnError || (EntryOnError = {}));
export var EntryBreakpoint;
(function (EntryBreakpoint) {
    EntryBreakpoint["before"] = "before";
    EntryBreakpoint["after"] = "after";
})(EntryBreakpoint || (EntryBreakpoint = {}));
export var PlacementMode;
(function (PlacementMode) {
    PlacementMode["local-only"] = "local-only";
    PlacementMode["prefer-local"] = "prefer-local";
    PlacementMode["least-loaded"] = "least-loaded";
    PlacementMode["any"] = "any";
    PlacementMode["pinned"] = "pinned";
    PlacementMode["label"] = "label";
})(PlacementMode || (PlacementMode = {}));
export const SchemaEntryRetry = Vts.object({
    max: Vts.number({ description: 'Retries after the first attempt (integer >= 0)' }),
    delay: Vts.number({ description: 'Milliseconds before the first retry (integer >= 0)' }),
    backoff: Vts.optional(Vts.number({ description: 'Factor per retry (>= 1)' })),
}, {
    description: 'Retry of a failed entry',
});
export const SchemaPlacementHint = Vts.object({
    mode: Vts.enum(PlacementMode),
    node: Vts.optional(Vts.string({ description: 'Node id, required for mode pinned' })),
    labels: Vts.optional(SchemaRecordString),
}, {
    description: 'Router hint where a step may run',
});
export const SchemaEntrySettings = Vts.object({
    timeout: Vts.optional(Vts.number({ description: 'Milliseconds per execution' })),
    deadline: Vts.optional(Vts.number({ description: 'Unix seconds, the condition timeout of format 1' })),
    retry: Vts.optional(SchemaEntryRetry),
    onError: Vts.optional(Vts.enum(EntryOnError)),
    breakpoint: Vts.optional(Vts.or([Vts.enum(EntryBreakpoint), Vts.null()], { description: 'Stop before or after the execution' })),
    placement: Vts.optional(SchemaPlacementHint),
}, {
    description: 'Settings of an entry',
});
//# sourceMappingURL=EntrySettings.js.map