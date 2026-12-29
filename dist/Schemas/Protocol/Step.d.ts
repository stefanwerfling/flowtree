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
}>;
export type WaitSpec = ExtractSchemaResultType<typeof SchemaWaitSpec>;
export declare const SchemaStepResultData: import("vts").ObjectSchema<{
    kind: import("vts").EnumSchema<StepKind>;
    outputs: import("vts").OptionalSchema<import("vts").ArraySchema<import("vts").ObjectSchema<{
        port: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    }>>>;
    split: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    wait: import("vts").OptionalSchema<import("vts").ObjectSchema<{
        params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
        until: import("vts").OptionalSchema<import("vts").NumberSchema>;
        event: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        port: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        timeoutPort: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        rerun: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>>;
    params: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").UnknownSchema>>;
    terminate: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    entry: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
}>;
export type StepResultData = ExtractSchemaResultType<typeof SchemaStepResultData>;
