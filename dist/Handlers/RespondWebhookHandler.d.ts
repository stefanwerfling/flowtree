import type { EntryHandler, PortDefinition, RunContext } from '../Runtime/EntryHandler.js';
import type { Params } from '../Runtime/Params.js';
import { type StepResult } from '../Runtime/StepResult.js';
import { type TemplateScope } from '../Runtime/TextTemplate.js';
import { type ConfigFieldHint, type RespondWebhookConfig, type WebhookResponseData } from '../Schemas/index.js';
export declare class RespondWebhookHandler implements EntryHandler<RespondWebhookConfig> {
    static readonly GLOBAL = "webhook.response";
    readonly type = "RespondWebhook";
    readonly version = 1;
    readonly category = "integration";
    readonly configSchema: import("vts").ObjectSchema<{
        status: import("vts").OptionalSchema<import("vts").NumberSchema>;
        headers: import("vts").OptionalSchema<import("vts").Object2Schema<import("vts").StringSchema<import("vts").StringSchemaOptions>, import("vts").StringSchema<import("vts").StringSchemaOptions>>>;
        bodyFrom: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
        text: import("vts").OptionalSchema<import("vts").StringSchema<import("vts").StringSchemaOptions>>;
    }>;
    readonly configHints: readonly ConfigFieldHint[];
    readonly docs: string;
    outputs(): readonly PortDefinition[];
    compile(config: RespondWebhookConfig): RespondWebhookConfig;
    static response(config: RespondWebhookConfig, scope: TemplateScope): WebhookResponseData;
    run(ctx: RunContext, params: Params, config: RespondWebhookConfig): StepResult;
}
