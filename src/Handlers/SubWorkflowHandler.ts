// New: basic entry SubWorkflow
import {ProcessStatus, type ProcessState, SchemaSubWorkflowConfig, type SubWorkflowConfig, type ParamSpec, ParamType, type ConfigFieldHint, type WorkflowDefinition} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext, SubprocessOptions} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';

/**
 * Child outcome the ProcessEngine puts into the params when it resumes the parent.
 */
export type SubprocessOutcome = {
    id: string;
    status?: ProcessStatus;
    result?: Params | null;
    outcome?: string;
    message?: string;
};

/**
 * SubWorkflow - runs a workflow as child process (Q5) and continues with its result (merged into the params, or
 * under `as`): on the port of the child's outcome (End `outcome`) when `outcomes` lists it, else on port action.
 * A failed child throws (onError / retry of the entry apply).
 *
 * A child that stops without ending (wait, breakpoint): with a persistent runtime (ProcessEngine) the token waits for
 * event `subprocess:<child id>`; the engine resumes it with the outcome under params[SubWorkflowHandler.PARAM] and the
 * entry runs again. Without, it throws.
 */
export class SubWorkflowHandler implements EntryHandler<SubWorkflowConfig> {

    /**
     * Param that carries the child outcome while waiting / on resume.
     */
    public static readonly PARAM = '__subprocess';

    public readonly type = 'SubWorkflow';
    public readonly version = 1;
    public readonly category = 'flow';
    public readonly configSchema = SchemaSubWorkflowConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'workflow', label: 'Workflow'},
        {path: 'version', label: 'Version'},
        {path: 'start', label: 'Start entry'},
        {path: 'as', label: 'Result name'},
        {path: 'outcomes', label: 'Outcomes as ports'}
    ];
    public readonly docs = [
        'Runs another workflow as a child process and waits for its end.',
        '',
        'The child gets the params; its result is merged into the params or stored as *Result name*.',
        '',
        'With *Outcomes as ports* every listed outcome of the child (the *Outcome* of the End it reached) gets a port of its',
        'own; a child that ends elsewhere continues on `action`.',
        '',
        '**Ports:** `action`, one per outcome. A failed child fails this entry (*On error* and *Retry* apply).'
    ].join('\n');

    /**
     * Event a parent waits for.
     * @param {string} childId
     * @returns {string}
     */
    public static event(childId: string): string {
        return `subprocess:${childId}`;
    }

    /**
     * Outcomes of a workflow: the distinct End outcomes, in the order of the entries (for the config form).
     * @param {WorkflowDefinition} definition
     * @returns {string[]}
     */
    public static outcomesOf(definition: WorkflowDefinition): string[] {
        const outcomes: string[] = [];

        for (const entry of definition.entries) {
            const outcome = entry.type === 'End' ? (entry.config as {outcome?: unknown;}).outcome : undefined;

            if (typeof outcome === 'string' && outcome !== '' && !outcomes.includes(outcome)) {
                outcomes.push(outcome);
            }
        }

        return outcomes;
    }

    public outputs(config: SubWorkflowConfig): readonly PortDefinition[] {
        const ports: PortDefinition[] = [{name: Ports.ACTION}];

        for (const outcome of config.outcomes ?? []) {
            if (outcome !== '' && !ports.some((p: PortDefinition): boolean => p.name.toLowerCase() === outcome.toLowerCase())) {
                ports.push({name: outcome, label: outcome});
            }
        }

        return ports;
    }

    /**
     * The child result under `as`; merged into the params without (its keys are not known here).
     * @param {SubWorkflowConfig} config
     * @param {readonly ParamSpec[]} input
     * @returns {ParamSpec[]}
     */
    public params(config: SubWorkflowConfig, input: readonly ParamSpec[]): ParamSpec[] {
        if (config.as === undefined || config.as === '') {
            return [...input];
        }

        return ParamSpecs.set(input, {path: config.as, type: ParamType.object, description: 'Result of the child process'});
    }

    public run(ctx: RunContext, params: Params, config: SubWorkflowConfig): StepResult | Promise<StepResult> {
        const pending = params[SubWorkflowHandler.PARAM] as SubprocessOutcome | undefined;

        if (pending !== undefined) {
            if (pending.status === undefined) {
                throw new Error(`sub-process ${pending.id} (${config.workflow}) is still running`);
            }

            const rest: Record<string, unknown> = {...params};

            delete rest[SubWorkflowHandler.PARAM];

            return this._finish(rest, config, pending.id, pending.status, pending.result ?? null, pending.message, pending.outcome);
        }

        const options: SubprocessOptions = {};

        if (config.version !== undefined) {
            options.version = config.version;
        }

        if (config.start !== undefined) {
            options.start = config.start;
        }

        const done = (child: ProcessState): StepResult => {
            if (child.status !== ProcessStatus.ended && child.status !== ProcessStatus.failed && child.status !== ProcessStatus.aborted && ctx.persistent) {
                return Step.wait({
                    event: SubWorkflowHandler.event(child.id),
                    rerun: true,
                    params: {...params, [SubWorkflowHandler.PARAM]: {id: child.id}}
                });
            }

            const stop = child.tokens.find((t: ProcessState['tokens'][number]): boolean => t.stop !== null)?.stop;
            const message = stop ? `${stop.reason}${stop.message === undefined ? '' : ` ${stop.message}`}` : undefined;

            return this._finish(params, config, child.id, child.status, child.result, message, child.outcome);
        };

        const child = ctx.subprocess(config.workflow, params, options);

        return child instanceof Promise ? child.then(done) : done(child);
    }

    /**
     * Continue with the child result or throw.
     * @param {Params} params
     * @param {SubWorkflowConfig} config
     * @param {string} id
     * @param {ProcessStatus} status
     * @param {Params|null} result
     * @param {string} message
     * @param {string} outcome End outcome of the child
     * @returns {StepResult}
     */
    protected _finish(params: Params, config: SubWorkflowConfig, id: string, status: ProcessStatus, result: Params | null, message?: string, outcome?: string): StepResult {
        if (status !== ProcessStatus.ended) {
            throw new Error(`sub-process ${id} (${config.workflow}) is ${status}${message === undefined ? '' : `: ${message}`}`);
        }

        const data = result ?? {};
        const lower = outcome?.toLowerCase();
        const port = lower === undefined ? undefined : config.outcomes?.find((o: string): boolean => o.toLowerCase() === lower);

        return Step.next(port ?? Ports.ACTION, config.as === undefined ? {...params, ...data} : {...params, [config.as]: data});
    }

}