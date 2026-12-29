// New: basic entry Set (params mapping, A5)
import {SchemaSetConfig, type SetConfig} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Set - changes params by path, in this order: keepOnly, copy (target <- source), values, remove. No code.
 */
export class SetHandler implements EntryHandler<SetConfig> {

    public readonly type = 'Set';
    public readonly version = 1;
    public readonly category = 'data';
    public readonly configSchema = SchemaSetConfig;

    public outputs(): readonly PortDefinition[] {
        return [{name: Ports.ACTION}];
    }

    public compile(config: SetConfig): SetConfig {
        // parse all paths once (throws on forbidden keys -> compile error)
        for (const path of [
            ...Object.keys(config.values ?? {}),
            ...Object.keys(config.copy ?? {}),
            ...Object.values(config.copy ?? {}),
            ...config.remove ?? []
        ]) {
            ParamPath.parse(path);
        }

        return config;
    }

    public run(_ctx: RunContext, params: Params, config: SetConfig): StepResult {
        let result: Record<string, unknown> = {...params};

        if (config.keepOnly !== undefined) {
            const keep: Record<string, unknown> = {};

            for (const key of config.keepOnly) {
                if (Object.hasOwn(result, key)) {
                    keep[key] = result[key];
                }
            }

            result = keep;
        }

        for (const [target, source] of Object.entries(config.copy ?? {})) {
            result = ParamPath.set(result, target, ParamPath.get(params, source));
        }

        for (const [target, value] of Object.entries(config.values ?? {})) {
            result = ParamPath.set(result, target, value);
        }

        for (const path of config.remove ?? []) {
            result = ParamPath.remove(result, path);
        }

        return Step.next(Ports.ACTION, result);
    }

}