import { ProcessStatus, SchemaSubWorkflowConfig, ParamType } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
export class SubWorkflowHandler {
    static PARAM = '__subprocess';
    type = 'SubWorkflow';
    version = 1;
    category = 'flow';
    configSchema = SchemaSubWorkflowConfig;
    configHints = [
        { path: 'workflow', label: 'Workflow' },
        { path: 'version', label: 'Version' },
        { path: 'start', label: 'Start entry' },
        { path: 'as', label: 'Result name' },
        { path: 'outcomes', label: 'Outcomes as ports' }
    ];
    docs = [
        'Runs another workflow as a child process and waits for its end.',
        '',
        'The child gets the params; its result is merged into the params or stored as *Result name*.',
        '',
        'With *Outcomes as ports* every listed outcome of the child (the *Outcome* of the End it reached) gets a port of its',
        'own; a child that ends elsewhere continues on `action`.',
        '',
        '**Ports:** `action`, one per outcome. A failed child fails this entry (*On error* and *Retry* apply).'
    ].join('\n');
    static event(childId) {
        return `subprocess:${childId}`;
    }
    static outcomesOf(definition) {
        const outcomes = [];
        for (const entry of definition.entries) {
            const outcome = entry.type === 'End' ? entry.config.outcome : undefined;
            if (typeof outcome === 'string' && outcome !== '' && !outcomes.includes(outcome)) {
                outcomes.push(outcome);
            }
        }
        return outcomes;
    }
    outputs(config) {
        const ports = [{ name: Ports.ACTION }];
        for (const outcome of config.outcomes ?? []) {
            if (outcome !== '' && !ports.some((p) => p.name.toLowerCase() === outcome.toLowerCase())) {
                ports.push({ name: outcome, label: outcome });
            }
        }
        return ports;
    }
    params(config, input) {
        if (config.as === undefined || config.as === '') {
            return [...input];
        }
        return ParamSpecs.set(input, { path: config.as, type: ParamType.object, description: 'Result of the child process' });
    }
    run(ctx, params, config) {
        const pending = params[SubWorkflowHandler.PARAM];
        if (pending !== undefined) {
            if (pending.status === undefined) {
                throw new Error(`sub-process ${pending.id} (${config.workflow}) is still running`);
            }
            const rest = { ...params };
            delete rest[SubWorkflowHandler.PARAM];
            return this._finish(rest, config, pending.id, pending.status, pending.result ?? null, pending.message, pending.outcome);
        }
        const options = {};
        if (config.version !== undefined) {
            options.version = config.version;
        }
        if (config.start !== undefined) {
            options.start = config.start;
        }
        const done = (child) => {
            if (child.status !== ProcessStatus.ended && child.status !== ProcessStatus.failed && child.status !== ProcessStatus.aborted && ctx.persistent) {
                return Step.wait({
                    event: SubWorkflowHandler.event(child.id),
                    rerun: true,
                    params: { ...params, [SubWorkflowHandler.PARAM]: { id: child.id } }
                });
            }
            const stop = child.tokens.find((t) => t.stop !== null)?.stop;
            const message = stop ? `${stop.reason}${stop.message === undefined ? '' : ` ${stop.message}`}` : undefined;
            return this._finish(params, config, child.id, child.status, child.result, message, child.outcome);
        };
        const child = ctx.subprocess(config.workflow, params, options);
        return child instanceof Promise ? child.then(done) : done(child);
    }
    _finish(params, config, id, status, result, message, outcome) {
        if (status !== ProcessStatus.ended) {
            throw new Error(`sub-process ${id} (${config.workflow}) is ${status}${message === undefined ? '' : `: ${message}`}`);
        }
        const data = result ?? {};
        const lower = outcome?.toLowerCase();
        const port = lower === undefined ? undefined : config.outcomes?.find((o) => o.toLowerCase() === lower);
        return Step.next(port ?? Ports.ACTION, config.as === undefined ? { ...params, ...data } : { ...params, [config.as]: data });
    }
}
//# sourceMappingURL=SubWorkflowHandler.js.map