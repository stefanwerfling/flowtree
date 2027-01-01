import { ExtractSchemaResultType } from 'vts';
import { ProcessStatus } from '../Process/ProcessState.js';
export declare const SchemaRemoteStepEntry: import("vts").ObjectSchema<{
    workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    typeVersion: import("vts").NumberSchema;
    name: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    config: import("vts").UnknownSchema;
    credentials: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>;
    timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type RemoteStepEntry = ExtractSchemaResultType<typeof SchemaRemoteStepEntry>;
export declare const SchemaRemoteStepRequest: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    owner: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    process: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    tenant: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    attempt: import("vts").NumberSchema;
    entry: import("vts").ObjectSchema<{
        workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        typeVersion: import("vts").NumberSchema;
        name: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        config: import("vts").UnknownSchema;
        credentials: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
            id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>>;
        timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>;
    params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    global: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    deadline: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    trace: import("vts").BooleanSchema;
}>;
export type RemoteStepRequest = ExtractSchemaResultType<typeof SchemaRemoteStepRequest>;
export declare const SchemaRemoteStepResult: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    process: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    result: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        kind: import("vts").EnumSchema<import("./Step.js").StepKind>;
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
                priority: import("vts").EnumSchema<import("../index.js").TaskPriority>;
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
    }>>;
    error: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        stack: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        code: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>>;
    ms: import("vts").NumberSchema;
}>;
export type RemoteStepResult = ExtractSchemaResultType<typeof SchemaRemoteStepResult>;
export declare const SchemaRemoteSubprocessRequest: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    owner: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    parent: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    tenant: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").OptionalSchema<import("vts").NumberSchema>;
    start: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
}>;
export type RemoteSubprocessRequest = ExtractSchemaResultType<typeof SchemaRemoteSubprocessRequest>;
export declare const SchemaRemoteSubprocessResult: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    process: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    status: import("vts").EnumSchema<ProcessStatus>;
    result: import("vts").OrSchema<import("vts").NullSchema | import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    error: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        stack: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        code: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>>;
}>;
export type RemoteSubprocessResult = ExtractSchemaResultType<typeof SchemaRemoteSubprocessResult>;
export declare const SchemaRemoteCancel: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    reason: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type RemoteCancel = ExtractSchemaResultType<typeof SchemaRemoteCancel>;
