import { ExtractSchemaResultType } from 'vts';
export declare enum ProcessStatus {
    'new' = "new",
    'running' = "running",
    'waiting' = "waiting",
    'ended' = "ended",
    'failed' = "failed",
    'aborted' = "aborted"
}
export declare enum TokenStatus {
    'ready' = "ready",
    'stopped' = "stopped"
}
export declare enum StopReason {
    'error' = "error",
    'breakpoint' = "breakpoint",
    'wait' = "wait",
    'remote' = "remote",
    'guard' = "guard",
    'missing-port' = "missing-port",
    'node-missing' = "node-missing",
    'aborted' = "aborted"
}
export declare const SchemaScopeFrame: import("vts").ObjectSchema<{
    split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    index: import("vts").NumberSchema;
    count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
}>;
export type ScopeFrame = ExtractSchemaResultType<typeof SchemaScopeFrame>;
export declare const SchemaStopError: import("vts").ObjectSchema<{
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    stack: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    code: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
}>;
export type StopError = ExtractSchemaResultType<typeof SchemaStopError>;
export declare const SchemaTokenStop: import("vts").ObjectSchema<{
    reason: import("vts").EnumSchema<StopReason>;
    at: import("vts").NumberSchema;
    message: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    error: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        stack: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        code: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    }>>;
}>;
export type TokenStop = ExtractSchemaResultType<typeof SchemaTokenStop>;
export declare const SchemaTokenWait: import("vts").ObjectSchema<{
    until: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    event: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    port: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    timeoutPort: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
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
        priority: import("vts").EnumSchema<import("./Task.js").TaskPriority>;
        claim: import("vts").BooleanSchema;
        errors: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
            key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>>>;
        created: import("vts").NumberSchema;
    }>>;
}>;
export type TokenWait = ExtractSchemaResultType<typeof SchemaTokenWait>;
export declare const SchemaTokenRemote: import("vts").ObjectSchema<{
    node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    result: import("vts").OptionalSchema<import("vts").UnknownSchema>;
    deadline: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type TokenRemote = ExtractSchemaResultType<typeof SchemaTokenRemote>;
export declare const SchemaToken: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    status: import("vts").EnumSchema<TokenStatus>;
    scope: import("vts").ArraySchema<import("vts").ObjectSchema<{
        split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        index: import("vts").NumberSchema;
        count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    }>>;
    attempt: import("vts").NumberSchema;
    stop: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
        reason: import("vts").EnumSchema<StopReason>;
        at: import("vts").NumberSchema;
        message: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        error: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            stack: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            code: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        }>>;
    }>>;
    wait: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
        until: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
        event: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        port: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        timeoutPort: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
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
            priority: import("vts").EnumSchema<import("./Task.js").TaskPriority>;
            claim: import("vts").BooleanSchema;
            errors: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            }>>>;
            created: import("vts").NumberSchema;
        }>>;
    }>>;
    breakpointPassed: import("vts").BooleanSchema;
    remote: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
        node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        result: import("vts").OptionalSchema<import("vts").UnknownSchema>;
        deadline: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>>;
}>;
export type Token = ExtractSchemaResultType<typeof SchemaToken>;
export declare const SchemaJoinArrival: import("vts").ObjectSchema<{
    token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    index: import("vts").NumberSchema;
    params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
}>;
export type JoinArrival = ExtractSchemaResultType<typeof SchemaJoinArrival>;
export declare const SchemaJoinState: import("vts").ObjectSchema<{
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    scope: import("vts").ArraySchema<import("vts").ObjectSchema<{
        split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        index: import("vts").NumberSchema;
        count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    }>>;
    arrived: import("vts").ArraySchema<import("vts").ObjectSchema<{
        token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        index: import("vts").NumberSchema;
        params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    }>>;
    received: import("vts").NumberSchema;
    done: import("vts").BooleanSchema;
    deadline: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
}>;
export type JoinState = ExtractSchemaResultType<typeof SchemaJoinState>;
export declare const SchemaRecordJoinState: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    scope: import("vts").ArraySchema<import("vts").ObjectSchema<{
        split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        index: import("vts").NumberSchema;
        count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    }>>;
    arrived: import("vts").ArraySchema<import("vts").ObjectSchema<{
        token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        index: import("vts").NumberSchema;
        params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    }>>;
    received: import("vts").NumberSchema;
    done: import("vts").BooleanSchema;
    deadline: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
}>>;
export type RecordJoinState = ExtractSchemaResultType<typeof SchemaRecordJoinState>;
export declare const SchemaProcessStats: import("vts").ObjectSchema<{
    steps: import("vts").NumberSchema;
    stepsTotal: import("vts").NumberSchema;
    runTime: import("vts").NumberSchema;
    workTime: import("vts").NumberSchema;
    began: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    ended: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
}>;
export type ProcessStats = ExtractSchemaResultType<typeof SchemaProcessStats>;
export declare const SchemaTraceRecord: import("vts").ObjectSchema<{
    at: import("vts").NumberSchema;
    token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    kind: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    ports: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
    ms: import("vts").NumberSchema;
    message: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    output: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
}>;
export type TraceRecord = ExtractSchemaResultType<typeof SchemaTraceRecord>;
export declare const SchemaProcessState: import("vts").ObjectSchema<{
    format: import("vts").NumberSchema;
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    revision: import("vts").NumberSchema;
    workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").NumberSchema;
    hash: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    autoAdopt: import("vts").BooleanSchema;
    status: import("vts").EnumSchema<ProcessStatus>;
    parentId: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    rootId: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    owner: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    tenant: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    triggerSource: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    meta: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    global: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
    tokens: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
        status: import("vts").EnumSchema<TokenStatus>;
        scope: import("vts").ArraySchema<import("vts").ObjectSchema<{
            split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            index: import("vts").NumberSchema;
            count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
        }>>;
        attempt: import("vts").NumberSchema;
        stop: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
            reason: import("vts").EnumSchema<StopReason>;
            at: import("vts").NumberSchema;
            message: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            error: import("vts").OptionalSchema<import("vts").ObjectSchema<{
                name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                stack: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                code: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NumberSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
            }>>;
        }>>;
        wait: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
            until: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
            event: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            port: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            timeoutPort: import("vts").OrSchema<import("vts").NullSchema | import("vts").StringSchema<import("vts").StringSchemaOptions>>;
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
                priority: import("vts").EnumSchema<import("./Task.js").TaskPriority>;
                claim: import("vts").BooleanSchema;
                errors: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
                    key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                    message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                }>>>;
                created: import("vts").NumberSchema;
            }>>;
        }>>;
        breakpointPassed: import("vts").BooleanSchema;
        remote: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
            node: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            request: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            result: import("vts").OptionalSchema<import("vts").UnknownSchema>;
            deadline: import("vts").OptionalSchema<import("vts").NumberSchema>;
        }>>;
    }>>;
    joins: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
        entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
        scope: import("vts").ArraySchema<import("vts").ObjectSchema<{
            split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            index: import("vts").NumberSchema;
            count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
        }>>;
        arrived: import("vts").ArraySchema<import("vts").ObjectSchema<{
            token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            index: import("vts").NumberSchema;
            params: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
        }>>;
        received: import("vts").NumberSchema;
        done: import("vts").BooleanSchema;
        deadline: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    }>>;
    stats: import("vts").ObjectSchema<{
        steps: import("vts").NumberSchema;
        stepsTotal: import("vts").NumberSchema;
        runTime: import("vts").NumberSchema;
        workTime: import("vts").NumberSchema;
        began: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
        ended: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    }>;
    result: import("vts").OrSchema<import("vts").NullSchema | import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    outcome: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    wakeAt: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
    trace: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        at: import("vts").NumberSchema;
        token: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        kind: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        ports: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        ms: import("vts").NumberSchema;
        message: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
        output: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    }>>>;
}>;
export type ProcessState = ExtractSchemaResultType<typeof SchemaProcessState>;
