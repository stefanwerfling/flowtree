import { type FormSpec, type TaskInfo, type TaskOutcome, TaskPriority, type UserTaskConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type TemplateScope } from '../Runtime/TextTemplate.js';
export declare class UserTaskHandler implements EntryHandler<UserTaskConfig> {
    static readonly EVENT = "task";
    static readonly RESULT_KEY = "task";
    static readonly DEFAULT_OUTCOMES: readonly TaskOutcome[];
    static readonly OUTCOME: RegExp;
    readonly type = "UserTask";
    readonly version = 1;
    readonly category = "human";
    readonly description = "A person approves, fills in a form or confirms; continues on the chosen outcome";
    readonly configSchema: import("vts").ObjectSchema<{
        title: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        description: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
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
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    readonly ownerOnly = true;
    static outcomes(config: UserTaskConfig): readonly TaskOutcome[];
    outputs(config: UserTaskConfig): readonly PortDefinition[];
    params(config: UserTaskConfig, input: readonly ParamSpec[], port: string): ParamSpec[];
    compile(config: UserTaskConfig): UserTaskConfig;
    run(ctx: RunContext, params: Params, config: UserTaskConfig): StepResult;
    protected _create(ctx: RunContext, params: Params, config: UserTaskConfig): StepResult;
    protected _submit(ctx: RunContext, params: Params, config: UserTaskConfig, task: TaskInfo): StepResult;
    protected _wait(task: TaskInfo, params?: Params): StepResult;
    protected _renderForm(form: FormSpec, scope: TemplateScope): FormSpec;
    protected _due(config: UserTaskConfig, params: Params, now: number): number | null;
}
