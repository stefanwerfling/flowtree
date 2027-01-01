import {ExtractSchemaResultType, Vts} from 'vts';
import {SchemaRecordString} from '../Workflow/Common.js';

/**
 * Enum JsonMode
 */
export enum JsonMode {
    'parse' = 'parse',
    'stringify' = 'stringify',
}

/**
 * Enum TextOperation
 */
export enum TextOperation {
    'between' = 'between',
    'replace' = 'replace',
    'upper' = 'upper',
    'lower' = 'lower',
    'capitalize' = 'capitalize',
    'trim' = 'trim',
    'match' = 'match',
    'extract' = 'extract',
    'split' = 'split',
    'join' = 'join',
    'length' = 'length',
}

/**
 * Enum DateOperation
 */
export enum DateOperation {
    'now' = 'now',
    'add' = 'add',
    'subtract' = 'subtract',
    'format' = 'format',
    'parts' = 'parts',
    'between' = 'between',
    'round' = 'round',
    'info' = 'info',
}

/**
 * Enum DateUnit
 */
export enum DateUnit {
    'milliseconds' = 'milliseconds',
    'seconds' = 'seconds',
    'minutes' = 'minutes',
    'hours' = 'hours',
    'days' = 'days',
    'weeks' = 'weeks',
    'months' = 'months',
    'years' = 'years',
}

/**
 * Enum DateRound
 */
export enum DateRound {
    'down' = 'down',
    'up' = 'up',
    'nearest' = 'nearest',
}

/**
 * Enum DebugLevel
 */
export enum DebugLevel {
    'severe' = 'severe',
    'warning' = 'warning',
    'info' = 'info',
    'config' = 'config',
    'fine' = 'fine',
}

/**
 * Enum GlobalDataMode
 */
export enum GlobalDataMode {
    'get' = 'get',
    'set' = 'set',
    'delete' = 'delete',
}

/**
 * Schema of FieldsConfig
 * Config of Fields (rename, remove or keep params)
 */
export const SchemaFieldsConfig = Vts.object({
    rename: Vts.optional(SchemaRecordString),
    remove: Vts.optional(Vts.array(Vts.string({description: 'Paths removed'}))),
    keep: Vts.optional(Vts.array(Vts.string({description: 'Only these paths are kept (after rename and remove)'}))),
}, {
    description: 'Config of Fields (rename, remove or keep params)',
});

/**
 * Type of schema FieldsConfig
 */
export type FieldsConfig = ExtractSchemaResultType<typeof SchemaFieldsConfig>;

/**
 * Schema of JsonConfig
 * Config of Json (text to data and back)
 */
export const SchemaJsonConfig = Vts.object({
    mode: Vts.enum(JsonMode),
    field: Vts.string({description: 'Param path of the value'}),
    target: Vts.optional(Vts.string({description: 'Param path of the result (default: the value)'})),
    pretty: Vts.optional(Vts.boolean({description: 'stringify: indented text'})),
}, {
    description: 'Config of Json (text to data and back)',
});

/**
 * Type of schema JsonConfig
 */
export type JsonConfig = ExtractSchemaResultType<typeof SchemaJsonConfig>;

/**
 * Schema of TextConfig
 * Config of Text (works on a text param)
 */
export const SchemaTextConfig = Vts.object({
    operation: Vts.enum(TextOperation),
    field: Vts.string({description: 'Param path of the text (join: of the list)'}),
    target: Vts.optional(Vts.string({description: 'Param path of the result (default: the text)'})),
    start: Vts.optional(Vts.string({description: 'between: text before the part (placeholders)'})),
    end: Vts.optional(Vts.string({description: 'between: text after the part (placeholders)'})),
    search: Vts.optional(Vts.string({description: 'replace / match / extract: text or regular expression (placeholders)'})),
    replacement: Vts.optional(Vts.string({description: 'replace: new text, $1 for a group with regex (placeholders)'})),
    regex: Vts.optional(Vts.boolean({description: 'search is a regular expression'})),
    ignoreCase: Vts.optional(Vts.boolean({description: 'Ignore case'})),
    all: Vts.optional(Vts.boolean({description: 'replace / extract: every occurrence (default: the first)'})),
    separator: Vts.optional(Vts.string({description: 'split / join: separator (default ",")'})),
}, {
    description: 'Config of Text (works on a text param)',
});

/**
 * Type of schema TextConfig
 */
export type TextConfig = ExtractSchemaResultType<typeof SchemaTextConfig>;

/**
 * Schema of DateTimeConfig
 * Config of DateTime (dates as ISO texts or Unix ms)
 */
export const SchemaDateTimeConfig = Vts.object({
    operation: Vts.enum(DateOperation),
    field: Vts.optional(Vts.string({description: 'Param path of the date (now: none)'})),
    target: Vts.optional(Vts.string({description: 'Param path of the result (default: the date; now: date, between: span, parts / info: dateInfo)'})),
    amount: Vts.optional(Vts.number({description: 'add / subtract: how many units; round: step in units (default 1)'})),
    amountFrom: Vts.optional(Vts.string({description: 'add / subtract: param path of the amount'})),
    unit: Vts.optional(Vts.enum(DateUnit)),
    format: Vts.optional(Vts.string({description: 'format: pattern like dd.MM.yyyy HH:mm, or iso / ms; result of the other operations (default iso)'})),
    timezone: Vts.optional(Vts.string({description: 'IANA time zone of the wall clock and of texts without offset (default UTC)'})),
    to: Vts.optional(Vts.string({description: 'between: param path of the second date'})),
    round: Vts.optional(Vts.enum(DateRound)),
    region: Vts.optional(Vts.string({description: 'info: German state for the holidays, e.g. BY (default: nationwide only)'})),
}, {
    description: 'Config of DateTime (dates as ISO texts or Unix ms)',
});

/**
 * Type of schema DateTimeConfig
 */
export type DateTimeConfig = ExtractSchemaResultType<typeof SchemaDateTimeConfig>;

/**
 * Schema of CalculateConfig
 * Config of Calculate (a formula with params)
 */
export const SchemaCalculateConfig = Vts.object({
    formula: Vts.string({description: 'Formula, e.g. (price * count) * 1.19; params by path, functions min max round floor ceil abs sqrt'}),
    target: Vts.optional(Vts.string({description: 'Param path of the result (default result)'})),
    decimals: Vts.optional(Vts.number({description: 'Round the result to decimals'})),
}, {
    description: 'Config of Calculate (a formula with params)',
});

/**
 * Type of schema CalculateConfig
 */
export type CalculateConfig = ExtractSchemaResultType<typeof SchemaCalculateConfig>;

/**
 * Schema of StopErrorConfig
 * Config of StopError (fails the process)
 */
export const SchemaStopErrorConfig = Vts.object({
    message: Vts.string({description: 'Error message (placeholders)'}),
}, {
    description: 'Config of StopError (fails the process)',
});

/**
 * Type of schema StopErrorConfig
 */
export type StopErrorConfig = ExtractSchemaResultType<typeof SchemaStopErrorConfig>;

/**
 * Schema of CounterConfig
 * Config of Counter (a number kept in the process)
 */
export const SchemaCounterConfig = Vts.object({
    name: Vts.string({description: 'Name of the counter'}),
    step: Vts.optional(Vts.number({description: 'Added on every run (default 1)'})),
    start: Vts.optional(Vts.number({description: 'Value before the first run (default 0)'})),
    reset: Vts.optional(Vts.boolean({description: 'Set to start instead of counting'})),
    target: Vts.optional(Vts.string({description: 'Param path of the value (default: the name)'})),
}, {
    description: 'Config of Counter (a number kept in the process)',
});

/**
 * Type of schema CounterConfig
 */
export type CounterConfig = ExtractSchemaResultType<typeof SchemaCounterConfig>;

/**
 * Schema of MaxTryConfig
 * Config of MaxTry (limits how often a path is taken per process)
 */
export const SchemaMaxTryConfig = Vts.object({
    max: Vts.number({description: 'Passes on port action, then port tryout'}),
    name: Vts.optional(Vts.string({description: 'Name of the try counter (default: the entry id)'})),
    keep: Vts.optional(Vts.boolean({description: 'Keep counting after tryout (default: start again)'})),
    target: Vts.optional(Vts.string({description: 'Param path of the try number (optional)'})),
}, {
    description: 'Config of MaxTry (limits how often a path is taken per process)',
});

/**
 * Type of schema MaxTryConfig
 */
export type MaxTryConfig = ExtractSchemaResultType<typeof SchemaMaxTryConfig>;

/**
 * Schema of JumpConfig
 * Config of Jump (continues at the Anchor of the same name, no edge)
 */
export const SchemaJumpConfig = Vts.object({
    anchor: Vts.string({description: 'Name of the Anchor'}),
}, {
    description: 'Config of Jump (continues at the Anchor of the same name, no edge)',
});

/**
 * Type of schema JumpConfig
 */
export type JumpConfig = ExtractSchemaResultType<typeof SchemaJumpConfig>;

/**
 * Schema of AnchorConfig
 * Config of Anchor (target of Jump entries)
 */
export const SchemaAnchorConfig = Vts.object({
    name: Vts.string({description: 'Name, unique in the workflow'}),
}, {
    description: 'Config of Anchor (target of Jump entries)',
});

/**
 * Type of schema AnchorConfig
 */
export type AnchorConfig = ExtractSchemaResultType<typeof SchemaAnchorConfig>;

/**
 * Schema of DebugConfig
 * Config of Debug (a message in the run trace and the log)
 */
export const SchemaDebugConfig = Vts.object({
    message: Vts.string({description: 'Message, template with {{ params.x }}'}),
    level: Vts.optional(Vts.enum(DebugLevel)),
    params: Vts.optional(Vts.boolean({description: 'Append the params as JSON'})),
}, {
    description: 'Config of Debug (a message in the run trace and the log)',
});

/**
 * Type of schema DebugConfig
 */
export type DebugConfig = ExtractSchemaResultType<typeof SchemaDebugConfig>;

/**
 * Schema of GlobalDataConfig
 * Config of GlobalData (values kept in the process across branches and loops)
 */
export const SchemaGlobalDataConfig = Vts.object({
    mode: Vts.enum(GlobalDataMode),
    values: SchemaRecordString,
}, {
    description: 'Config of GlobalData (values kept in the process across branches and loops)',
});

/**
 * Type of schema GlobalDataConfig
 */
export type GlobalDataConfig = ExtractSchemaResultType<typeof SchemaGlobalDataConfig>;