import { SchemaSetConfig } from '../Schemas/index.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class SetHandler {
    type = 'Set';
    version = 1;
    category = 'data';
    configSchema = SchemaSetConfig;
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    compile(config) {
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
    run(_ctx, params, config) {
        let result = { ...params };
        if (config.keepOnly !== undefined) {
            const keep = {};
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
//# sourceMappingURL=SetHandler.js.map