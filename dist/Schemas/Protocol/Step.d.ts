import { ExtractSchemaResultType } from 'vts';
export declare enum StepKind {
    'emit' = "emit",
    'wait' = "wait",
    'end' = "end",
    'jump' = "jump"
}
export declare const SchemaEmitOutput: import("vts").ObjectSchema<{
    port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
}>;
export type EmitOutput = ExtractSchemaResultType<typeof SchemaEmitOutput>;
export declare const SchemaWaitSpec: import("vts").ObjectSchema<{
    params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    until: import("vts").OptionalSchema<import("vts").NumberSchema>;
    event: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    port: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    timeoutPort: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    rerun: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    task: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        title: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        form: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            fields: import("vts").ArraySchema<import("vts").ObjectSchema<{
                key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                type: import("vts").EnumSchema<import("../index.js").FormFieldType>;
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
        priority: import("vts").EnumSchema<import("../Process/Task.js").TaskPriority>;
        claim: import("vts").BooleanSchema;
        errors: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>>>;
        created: import("vts").NumberSchema;
    }>>;
}>;
export type WaitSpec = ExtractSchemaResultType<typeof SchemaWaitSpec>;
export declare const SchemaStepResultData: import("vts").ObjectSchema<{
    kind: import("vts").EnumSchema<StepKind>;
    outputs: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    }>>>;
    split: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    message: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    wait: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
        until: import("vts").OptionalSchema<import("vts").NumberSchema>;
        event: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        port: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        timeoutPort: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        rerun: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        task: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            title: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            form: import("vts").OptionalSchema<import("vts").ObjectSchema<{
                fields: import("vts").ArraySchema<import("vts").ObjectSchema<{
                    key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                    type: import("vts").EnumSchema<import("../index.js").FormFieldType>;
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
            priority: import("vts").EnumSchema<import("../Process/Task.js").TaskPriority>;
            claim: import("vts").BooleanSchema;
            errors: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            }>>>;
            created: import("vts").NumberSchema;
        }>>;
    }>>;
    params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    terminate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    outcome: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    entry: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type StepResultData = ExtractSchemaResultType<typeof SchemaStepResultData>;
