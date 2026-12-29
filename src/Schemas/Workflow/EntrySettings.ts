import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordString} from './Common.js';

/**
 * Enum EntryOnError
 */
export enum EntryOnError {
    'stop' = 'stop',
    'port' = 'port',
}

/**
 * Enum EntryBreakpoint
 */
export enum EntryBreakpoint {
    'before' = 'before',
    'after' = 'after',
}

/**
 * Enum PlacementMode
 */
export enum PlacementMode {
    'local-only' = 'local-only',
    'prefer-local' = 'prefer-local',
    'least-loaded' = 'least-loaded',
    'any' = 'any',
    'pinned' = 'pinned',
    'label' = 'label',
}

/**
 * Schema of EntryRetry
 * Retry of a failed entry
 */
export const SchemaEntryRetry = Vts.object({
    max: Vts.number({description: 'Retries after the first attempt (integer >= 0)'}),
    delay: Vts.number({description: 'Milliseconds before the first retry (integer >= 0)'}),
    backoff: Vts.optional(Vts.number({description: 'Factor per retry (>= 1)'})),
}, {
    description: 'Retry of a failed entry',
});

/**
 * Type of schema EntryRetry
 */
export type EntryRetry = ExtractSchemaResultType<typeof SchemaEntryRetry>;

/**
 * Schema of PlacementHint
 * Router hint where a step may run
 */
export const SchemaPlacementHint = Vts.object({
    mode: Vts.enum(PlacementMode),
    node: Vts.optional(Vts.string({description: 'Node id, required for mode pinned'})),
    labels: Vts.optional(SchemaRecordString),
}, {
    description: 'Router hint where a step may run',
});

/**
 * Type of schema PlacementHint
 */
export type PlacementHint = ExtractSchemaResultType<typeof SchemaPlacementHint>;

/**
 * Schema of EntrySettings
 * Settings of an entry
 */
export const SchemaEntrySettings = Vts.object({
    timeout: Vts.optional(Vts.number({description: 'Milliseconds per execution'})),
    deadline: Vts.optional(Vts.number({description: 'Unix seconds, the condition timeout of format 1'})),
    retry: Vts.optional(SchemaEntryRetry),
    onError: Vts.optional(Vts.enum(EntryOnError)),
    breakpoint: Vts.optional(Vts.or([Vts.enum(EntryBreakpoint), Vts.null()], {description: 'Stop before or after the execution'})),
    placement: Vts.optional(SchemaPlacementHint),
}, {
    description: 'Settings of an entry',
});

/**
 * Type of schema EntrySettings
 */
export type EntrySettings = ExtractSchemaResultType<typeof SchemaEntrySettings>;