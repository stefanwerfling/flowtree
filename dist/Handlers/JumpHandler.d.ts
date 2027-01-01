import type { CompileScope, EntryHandler, EntryInfo, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type JumpConfig } from '../Schemas/index.js';
export type JumpCompiled = JumpConfig & {
    target?: string;
};
export declare class JumpHandler implements EntryHandler<JumpCompiled> {
    static readonly TYPE = "Jump";
    readonly type = "Jump";
    readonly version = 1;
    readonly category = "flow";
    readonly configSchema: import("vts").ObjectSchema<{
        anchor: import("vts").StringSchema<import("vts").StringSchemaOptions>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    jumpTo(config: JumpCompiled): string | null;
    compile(config: JumpCompiled, _entry: EntryInfo, scope: CompileScope): JumpCompiled;
    run(_ctx: RunContext, params: Params, config: JumpCompiled): StepResult;
}
