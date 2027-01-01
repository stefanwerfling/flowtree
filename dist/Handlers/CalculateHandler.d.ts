import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type CalculateConfig, type ConfigFieldHint, type ParamSpec } from '../Schemas/index.js';
import { type FormulaNode } from './Formula.js';
export declare class CalculateHandler implements EntryHandler<CalculateConfig> {
    static readonly TYPE = "Calculate";
    static readonly TARGET = "result";
    protected _parsed: Map<string, FormulaNode>;
    readonly type = "Calculate";
    readonly version = 1;
    readonly category = "math";
    readonly configSchema: import("vts").ObjectSchema<{
        formula: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        target: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        decimals: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: CalculateConfig, input: readonly ParamSpec[], port: string): ParamSpec[];
    compile(config: CalculateConfig): CalculateConfig;
    run(_ctx: RunContext, params: Params, config: CalculateConfig): StepResult;
    protected _node(formula: string): FormulaNode;
}
