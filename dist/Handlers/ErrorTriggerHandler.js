import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { ParamType, SchemaErrorTriggerConfig } from '../Schemas/index.js';
import { TriggerFilter } from './TriggerFilter.js';
export class ErrorTriggerHandler {
    static TYPE = 'ErrorTrigger';
    static FAILED = 'failed';
    type = ErrorTriggerHandler.TYPE;
    version = 1;
    category = 'trigger';
    start = true;
    configSchema = SchemaErrorTriggerConfig;
    configHints = [
        { path: 'workflows', label: 'Only for the workflows' },
        { path: 'filter', label: 'Filter' }
    ];
    docs = [
        'Starts a process when a process of another workflow fails, e.g. to inform someone.',
        '',
        '**Values:** `failed.process`, `failed.workflow`, `failed.version`, `failed.entry`, `failed.error`.',
        '',
        'With a *Filter* (rules like a Condition on these values, e.g. `failed.error` *contains* `timeout`) only matching',
        'failures start a process.',
        '',
        '**Ports:** `action`.'
    ].join('\n');
    outputs() {
        return [{ name: Ports.ACTION }];
    }
    params(_config, input) {
        const f = ErrorTriggerHandler.FAILED;
        return ParamSpecs.set(input, { path: `${f}.process`, type: ParamType.string, label: 'Failed process' }, { path: `${f}.workflow`, type: ParamType.string, label: 'Workflow of the failed process' }, { path: `${f}.version`, type: ParamType.number, label: 'Workflow version' }, { path: `${f}.entry`, type: ParamType.string, label: 'Entry that failed' }, { path: `${f}.error`, type: ParamType.string, label: 'Error message' });
    }
    compile(config) {
        const issues = TriggerFilter.issues(config.filter);
        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }
        return config;
    }
    run(_ctx, params) {
        return Step.next(Ports.ACTION, params);
    }
}
//# sourceMappingURL=ErrorTriggerHandler.js.map