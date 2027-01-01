import { ExtractSchemaResultType } from 'vts';
import { TaskPriority } from '../Process/Task.js';
export declare enum ConditionOperator {
    'eq' = "eq",
    'ne' = "ne",
    'gt' = "gt",
    'gte' = "gte",
    'lt' = "lt",
    'lte' = "lte",
    'exists' = "exists",
    'empty' = "empty",
    'in' = "in",
    'contains' = "contains",
    'regex' = "regex"
}
export declare enum JoinMode {
    'all' = "all",
    'any' = "any",
    'count' = "count"
}
export declare enum JoinMerge {
    'array' = "array",
    'object' = "object",
    'first' = "first"
}
export declare enum JoinRest {
    'cancel' = "cancel",
    'continue' = "continue"
}
export declare enum ConditionMatch {
    'all' = "all",
    'any' = "any"
}
export declare const SchemaStartConfig: import("vts").ObjectSchema<{
    form: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        fields: import("vts").ArraySchema<import("vts").ObjectSchema<{
            key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            type: import("vts").EnumSchema<import("../Workflow/Form.js").FormFieldType>;
            label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            help: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            required: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            default: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            options: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                value: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            }>>>;
            min: import("vts").OptionalSchema<import("vts").NumberSchema>;
            max: import("vts").OptionalSchema<import("vts").NumberSchema>;
            pattern: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            readOnly: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            visibleIf: import("vts").OptionalSchema<import("vts").ObjectSchema<{
                key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                equals: import("vts").UnknownSchema;
            }>>;
        }>>;
    }>>;
    description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type StartConfig = ExtractSchemaResultType<typeof SchemaStartConfig>;
export declare const SchemaEndConfig: import("vts").ObjectSchema<{
    terminate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    outcome: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type EndConfig = ExtractSchemaResultType<typeof SchemaEndConfig>;
export declare const SchemaConditionLeaf: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    op: import("vts").EnumSchema<ConditionOperator>;
    value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type ConditionLeaf = ExtractSchemaResultType<typeof SchemaConditionLeaf>;
export declare const SchemaConditionRule: import("vts").ObjectSchema<{
    field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
    value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
    rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        op: import("vts").EnumSchema<ConditionOperator>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>>>;
}>;
export type ConditionRule = ExtractSchemaResultType<typeof SchemaConditionRule>;
export declare const SchemaConditionConfig: import("vts").ObjectSchema<{
    field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
    value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
    rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
        rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            op: import("vts").EnumSchema<ConditionOperator>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        }>>>;
    }>>>;
}>;
export type ConditionConfig = ExtractSchemaResultType<typeof SchemaConditionConfig>;
export declare const SchemaSwitchCase: import("vts").ObjectSchema<{
    port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
    valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
    rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
        rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            op: import("vts").EnumSchema<ConditionOperator>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        }>>>;
    }>>>;
}>;
export type SwitchCase = ExtractSchemaResultType<typeof SchemaSwitchCase>;
export declare const SchemaSwitchConfig: import("vts").ObjectSchema<{
    field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    cases: import("vts").ArraySchema<import("vts").ObjectSchema<{
        port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
        valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
        rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            field: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            op: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionOperator>>;
            value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            match: import("vts").OptionalSchema<import("vts").EnumSchema<ConditionMatch>>;
            rules: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                op: import("vts").EnumSchema<ConditionOperator>;
                value: import("vts").OptionalSchema<import("vts").UnknownSchema>;
                valueFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            }>>>;
        }>>>;
    }>>;
    ignoreCase: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type SwitchConfig = ExtractSchemaResultType<typeof SchemaSwitchConfig>;
export declare const SchemaSetConfig: import("vts").ObjectSchema<{
    values: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    copy: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    remove: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    keepOnly: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type SetConfig = ExtractSchemaResultType<typeof SchemaSetConfig>;
export declare const SchemaSplitConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    batchSize: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type SplitConfig = ExtractSchemaResultType<typeof SchemaSplitConfig>;
export declare const SchemaJoinConfig: import("vts").ObjectSchema<{
    mode: import("vts").OptionalSchema<import("vts").EnumSchema<JoinMode>>;
    count: import("vts").OptionalSchema<import("vts").NumberSchema>;
    merge: import("vts").OptionalSchema<import("vts").EnumSchema<JoinMerge>>;
    key: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    rest: import("vts").OptionalSchema<import("vts").EnumSchema<JoinRest>>;
}>;
export type JoinConfig = ExtractSchemaResultType<typeof SchemaJoinConfig>;
export declare const SchemaAggregateConfig: import("vts").ObjectSchema<{
    field: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type AggregateConfig = ExtractSchemaResultType<typeof SchemaAggregateConfig>;
export declare const SchemaWaitConfig: import("vts").ObjectSchema<{
    seconds: import("vts").OptionalSchema<import("vts").NumberSchema>;
    until: import("vts").OptionalSchema<import("vts").NumberSchema>;
    event: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type WaitConfig = ExtractSchemaResultType<typeof SchemaWaitConfig>;
export declare const SchemaSubWorkflowConfig: import("vts").ObjectSchema<{
    workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").OptionalSchema<import("vts").NumberSchema>;
    start: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    outcomes: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type SubWorkflowConfig = ExtractSchemaResultType<typeof SchemaSubWorkflowConfig>;
export declare const SchemaUserTaskAssignees: import("vts").ObjectSchema<{
    users: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    groups: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    roles: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    expression: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type UserTaskAssignees = ExtractSchemaResultType<typeof SchemaUserTaskAssignees>;
export declare const SchemaUserTaskDue: import("vts").ObjectSchema<{
    seconds: import("vts").OptionalSchema<import("vts").NumberSchema>;
    until: import("vts").OptionalSchema<import("vts").NumberSchema>;
    param: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type UserTaskDue = ExtractSchemaResultType<typeof SchemaUserTaskDue>;
export declare const SchemaUserTaskConfig: import("vts").ObjectSchema<{
    title: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    form: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        fields: import("vts").ArraySchema<import("vts").ObjectSchema<{
            key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            type: import("vts").EnumSchema<import("../Workflow/Form.js").FormFieldType>;
            label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            help: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            required: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            default: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            options: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                value: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            }>>>;
            min: import("vts").OptionalSchema<import("vts").NumberSchema>;
            max: import("vts").OptionalSchema<import("vts").NumberSchema>;
            pattern: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            readOnly: import("vts").OptionalSchema<import("vts").BooleanSchema>;
            visibleIf: import("vts").OptionalSchema<import("vts").ObjectSchema<{
                key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                equals: import("vts").UnknownSchema;
            }>>;
        }>>;
    }>>;
    outcomes: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        style: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        validate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>>>;
    assignees: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        users: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        groups: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        roles: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        expression: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>>;
    due: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        seconds: import("vts").OptionalSchema<import("vts").NumberSchema>;
        until: import("vts").OptionalSchema<import("vts").NumberSchema>;
        param: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>>;
    priority: import("vts").OptionalSchema<import("vts").EnumSchema<TaskPriority>>;
    resultKey: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    claim: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type UserTaskConfig = ExtractSchemaResultType<typeof SchemaUserTaskConfig>;
