import type { EntryHandler, HandlerCredential, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type ConfigFieldHint, type ParamSpec, type WebhookConfig } from '../Schemas/index.js';
export declare class WebhookHandler implements EntryHandler<WebhookConfig> {
    static readonly MAX_TIMEOUT = 300;
    readonly type = "Webhook";
    readonly version = 1;
    readonly category = "trigger";
    readonly start = true;
    readonly configSchema: import("vts").ObjectSchema<{
        path: import("vts").StringSchema<import("vts").StringSchemaOptions>;
        method: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").WebhookMethod>>;
        auth: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").WebhookAuth>>;
        response: import("vts").OptionalSchema<import("vts").EnumSchema<import("../Schemas/index.js").WebhookResponse>>;
        timeout: import("vts").OptionalSchema<import("vts").NumberSchema>;
    }>;
    readonly credentials: readonly HandlerCredential[];
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    params(config: WebhookConfig, input: readonly ParamSpec[]): ParamSpec[];
    compile(config: WebhookConfig): WebhookConfig;
    run(_ctx: RunContext, params: Params): StepResult;
}
