import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type DebugConfig, DebugLevel } from '../Schemas/index.js';
export declare class DebugHandler implements EntryHandler<DebugConfig> {
    static readonly TYPE = "Debug";
    static readonly MAX_PARAMS = 2000;
    static readonly LEVELS: Readonly<Record<DebugLevel, number>>;
    readonly type = "Debug";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        message: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        level: import("vts").OptionalSchema<import("vts").EnumSchema<DebugLevel>>;
        params: import("vts").OptionalSchema<import("vts").BooleanSchema>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    static message(config: DebugConfig, params: Params, ctx: RunContext): string;
    outputs(): readonly PortDefinition[];
    compile(config: DebugConfig): DebugConfig;
    run(ctx: RunContext, params: Params, config: DebugConfig): StepResult;
}
