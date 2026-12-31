import { ProcessStatus, type SubWorkflowConfig, type ParamSpec, type ConfigFieldHint } from '../Schemas/index.js';
import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
export type SubprocessOutcome = {
    id: string;
    status?: ProcessStatus;
    result?: Params | null;
    message?: string;
};
export declare class SubWorkflowHandler implements EntryHandler<SubWorkflowConfig> {
    static readonly PARAM = "__subprocess";
    readonly type = "SubWorkflow";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        workflow: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        version: import("vts").OptionalSchema<import("vts").NumberSchema>;
        start: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        as: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    static event(childId: string): string;
    outputs(): readonly PortDefinition[];
    params(config: SubWorkflowConfig, input: readonly ParamSpec[], port: string): ParamSpec[];
    run(ctx: RunContext, params: Params, config: SubWorkflowConfig): StepResult | Promise<StepResult>;
    protected _finish(params: Params, config: SubWorkflowConfig, id: string, status: ProcessStatus, result: Params | null, message?: string): StepResult;
}
