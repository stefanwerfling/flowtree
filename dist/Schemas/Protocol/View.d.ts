import { ExtractSchemaResultType } from 'vts';
export declare const SchemaDefinitionRef: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").NumberSchema;
    hash: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type DefinitionRef = ExtractSchemaResultType<typeof SchemaDefinitionRef>;
export declare const SchemaProcessSnapshot: import("vts").ObjectSchema<{
    process: import("vts").ObjectSchema<{
        format: import("vts").NumberSchema;
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        revision: import("vts").NumberSchema;
        workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        version: import("vts").NumberSchema;
        hash: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        autoAdopt: import("vts").BooleanSchema;
        status: import("vts").EnumSchema<import("../Process/ProcessState.js").ProcessStatus>;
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
            status: import("vts").EnumSchema<import("../Process/ProcessState.js").TokenStatus>;
            scope: import("vts").ArraySchema<import("vts").ObjectSchema<{
                split: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                index: import("vts").NumberSchema;
                count: import("vts").OrSchema<import("vts").NullSchema | import("vts").NumberSchema>;
            }>>;
            attempt: import("vts").NumberSchema;
            stop: import("vts").OrSchema<import("vts").NullSchema | import("vts").ObjectSchema<{
                reason: import("vts").EnumSchema<import("../Process/ProcessState.js").StopReason>;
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
    definition: import("vts").ObjectSchema<{
        id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        version: import("vts").NumberSchema;
        hash: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>;
}>;
export type ProcessSnapshot = ExtractSchemaResultType<typeof SchemaProcessSnapshot>;
export declare const SchemaWorkflowListItem: import("vts").ObjectSchema<{
    id: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    version: import("vts").NumberSchema;
    name: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    tenant: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    updated: import("vts").OptionalSchema<import("vts").NumberSchema>;
}>;
export type WorkflowListItem = ExtractSchemaResultType<typeof SchemaWorkflowListItem>;
export declare const SchemaCompileIssueData: import("vts").ObjectSchema<{
    path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
}>;
export type CompileIssueData = ExtractSchemaResultType<typeof SchemaCompileIssueData>;
export declare const SchemaCompileErrors: import("vts").ObjectSchema<{
    protocol: import("vts").NumberSchema;
    workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    errors: import("vts").ArraySchema<import("vts").ObjectSchema<{
        path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>;
    warnings: import("vts").ArraySchema<import("vts").ObjectSchema<{
        path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>>;
}>;
export type CompileErrors = ExtractSchemaResultType<typeof SchemaCompileErrors>;
