import { ExtractSchemaResultType } from 'vts';
export declare enum TaskPriority {
    'low' = "low",
    'normal' = "normal",
    'high' = "high"
}
export declare const SchemaTaskOutcome: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    style: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    validate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
}>;
export type TaskOutcome = ExtractSchemaResultType<typeof SchemaTaskOutcome>;
export declare const SchemaTaskAssignees: import("vts").ObjectSchema<{
    users: import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    groups: import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    roles: import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type TaskAssignees = ExtractSchemaResultType<typeof SchemaTaskAssignees>;
export declare const SchemaTaskFieldError: import("vts").ObjectSchema<{
    key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type TaskFieldError = ExtractSchemaResultType<typeof SchemaTaskFieldError>;
export declare const SchemaTaskInfo: import("vts").ObjectSchema<{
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
    outcomes: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        label: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        style: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        validate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>>;
    assignees: import("vts").ObjectSchema<{
        users: import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        groups: import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        roles: import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    due: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    priority: import("vts").EnumSchema<TaskPriority>;
    claim: import("vts").BooleanSchema;
    errors: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>>;
    created: import("vts").NumberSchema;
}>;
export type TaskInfo = ExtractSchemaResultType<typeof SchemaTaskInfo>;
export declare const SchemaTaskSubmission: import("vts").ObjectSchema<{
    outcome: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    values: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    by: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    at: import("vts").NumberSchema;
}>;
export type TaskSubmission = ExtractSchemaResultType<typeof SchemaTaskSubmission>;
