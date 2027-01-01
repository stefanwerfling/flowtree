import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type StartConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
export declare class StartHandler implements EntryHandler<StartConfig> {
    readonly type = "Start";
    readonly version = 1;
    readonly category = "trigger";
    readonly start = true;
    readonly configSchema: import("vts").ObjectSchema<{
        form: import("vts").OptionalSchema<import("vts").ObjectSchema<{
            fields: import("vts").ArraySchema<import("vts").ObjectSchema<{
                key: import("vts").StringSchema<import("vts").StringSchemaOptions>;
                type: import("vts").EnumSchema<import("../Schemas/index.js").FormFieldType>;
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
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: StartConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: StartConfig): StartConfig;
    run(_ctx: RunContext, params: Params): StepResult;
}
