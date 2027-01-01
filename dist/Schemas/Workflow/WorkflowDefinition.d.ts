import { ExtractSchemaResultType } from 'vts';
export declare enum TraceMode {
    'off' = "off",
    'steps' = "steps",
    'params' = "params"
}
export declare const SchemaWorkflowLimits: import("vts").ObjectSchema<{
    maxSteps: import("vts").OptionalSchema<import("vts").NumberSchema>;
    maxRunTime: import("vts").OptionalSchema<import("vts").NumberSchema>;
    maxTokens: import("vts").OptionalSchema<import("vts").NumberSchema>;
    deadline: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>>;
}>;
export type WorkflowLimits = ExtractSchemaResultType<typeof SchemaWorkflowLimits>;
export declare const SchemaWorkflowRetention: import("vts").ObjectSchema<{
    days: import("vts").OptionalSchema<import("vts").NumberSchema>;
    failedDays: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type WorkflowRetention = ExtractSchemaResultType<typeof SchemaWorkflowRetention>;
export declare const SchemaWorkflowSettings: import("vts").ObjectSchema<{
    autoAdopt: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    limits: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        maxSteps: import("vts").OptionalSchema<import("vts").NumberSchema>;
        maxRunTime: import("vts").OptionalSchema<import("vts").NumberSchema>;
        maxTokens: import("vts").OptionalSchema<import("vts").NumberSchema>;
        deadline: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>>;
    }>>;
    errorWorkflow: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    trace: import("vts").OptionalSchema<import("vts").EnumSchema<TraceMode>>;
    retention: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        days: import("vts").OptionalSchema<import("vts").NumberSchema>;
        failedDays: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>>;
}>;
export type WorkflowSettings = ExtractSchemaResultType<typeof SchemaWorkflowSettings>;
export declare const SchemaWorkflowDefinition: import("vts").ObjectSchema<{
    format: import("vts").NumberSchema;
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").NumberSchema;
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    tenant: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    settings: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        autoAdopt: import("vts").OptionalSchema<import("vts").BooleanSchema>;
        limits: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            maxSteps: import("vts").OptionalSchema<import("vts").NumberSchema>;
            maxRunTime: import("vts").OptionalSchema<import("vts").NumberSchema>;
            maxTokens: import("vts").OptionalSchema<import("vts").NumberSchema>;
            deadline: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>>;
        }>>;
        errorWorkflow: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        trace: import("vts").OptionalSchema<import("vts").EnumSchema<TraceMode>>;
        retention: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            days: import("vts").OptionalSchema<import("vts").NumberSchema>;
            failedDays: import("vts").OptionalSchema<import("vts").NumberSchema>;
        }>>;
    }>>;
    entries: import("vts").ArraySchema<import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        typeVersion: import("vts").NumberSchema;
        name: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        config: import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>;
        credentials: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").ObjectSchema<{
            id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            type: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>>>;
        settings: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
            deadline: import("vts").OptionalSchema<import("vts").NumberSchema>;
            retry: import("vts").OptionalSchema<import("vts").ObjectSchema<{
                max: import("vts").NumberSchema;
                delay: import("vts").NumberSchema;
                backoff: import("vts").OptionalSchema<import("vts").NumberSchema>;
            }>>;
            onError: import("vts").OptionalSchema<import("vts").EnumSchema<import("./EntrySettings.js").EntryOnError>>;
            breakpoint: import("vts").OptionalSchema<import("vts").OrSchema<import("vts").NullSchema | import("vts").EnumSchema<import("./EntrySettings.js").EntryBreakpoint>>>;
            placement: import("vts").OptionalSchema<import("vts").ObjectSchema<{
                mode: import("vts").EnumSchema<import("./EntrySettings.js").PlacementMode>;
                node: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
                labels: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
            }>>;
        }>>;
        ui: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            x: import("vts").OptionalSchema<import("vts").NumberSchema>;
            y: import("vts").OptionalSchema<import("vts").NumberSchema>;
            color: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            border: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            connector: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            icon: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
            note: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        }>>;
        meta: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    }>>;
    edges: import("vts").ArraySchema<import("vts").ObjectSchema<{
        from: import("vts").ObjectSchema<{
            entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        }>;
        to: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            port: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        }>>;
        target: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            entry: import("vts").StringSchema<import("vts").StringSchemaOptions>;
            workflow: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        }>>;
    }>>;
    meta: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
}>;
export type WorkflowDefinition = ExtractSchemaResultType<typeof SchemaWorkflowDefinition>;
