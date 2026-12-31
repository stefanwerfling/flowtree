// New: basic entry UserTask (approval, form, info, confirm by people)
import {FormValidator} from '../Model/FormValidator.js';
import {type FormSpec,
    SchemaUserTaskConfig,
    type TaskFieldError,
    type TaskInfo,
    type TaskOutcome,
    TaskPriority,
    type UserTaskConfig, type ParamSpec, ParamType, type ConfigFieldHint, ConfigWidget} from '../Schemas/index.js';
import type {EntryHandler, PortDefinition, RunContext} from '../Runtime/EntryHandler.js';
import {ParamSpecs} from '../Runtime/ParamSpecs.js';
import type {Params} from '../Runtime/Params.js';
import {ParamPath} from '../Runtime/ParamPath.js';
import {Ports} from '../Runtime/Ports.js';
import {Step, type StepResult} from '../Runtime/StepResult.js';
import {type TemplateScope, TextTemplate} from '../Runtime/TextTemplate.js';

/**
 * UserTask - a person decides: the token waits for the event `task` with a TaskInfo (title, form, outcomes,
 * candidates, due time — templates rendered now); a server lists it, the user submits, the server resumes with
 * `{[resultKey]: {outcome, values, by, at}}` and the entry runs again (rerun):
 * - valid submission: continue on the port of the outcome, params[resultKey] = submission with checked values
 * - invalid: wait again with task.errors (the submission is removed from the params)
 * - due time passed while waiting: port timeout
 * Always runs on the owner node of the process (ownerOnly).
 */
export class UserTaskHandler implements EntryHandler<UserTaskConfig> {

    /**
     * Event the token waits for.
     */
    public static readonly EVENT = 'task';

    /**
     * Default params key of the submission.
     */
    public static readonly RESULT_KEY = 'task';

    /**
     * Outcome when none is configured.
     */
    public static readonly DEFAULT_OUTCOMES: readonly TaskOutcome[] = [{id: 'done', label: 'Done', style: 'primary'}];

    /**
     * Outcome id syntax (a port name).
     */
    public static readonly OUTCOME = /^[a-z][a-z0-9_-]*$/u;

    public readonly type = 'UserTask';
    public readonly version = 1;
    public readonly category = 'human';
    public readonly description = 'A person approves, fills in a form or confirms; continues on the chosen outcome';
    public readonly configSchema = SchemaUserTaskConfig;
    public readonly configHints: readonly ConfigFieldHint[] = [
        {path: 'title', label: 'Title', widget: ConfigWidget.template},
        {path: 'description', label: 'Description', widget: ConfigWidget.templateText},
        {path: 'form', label: 'Form'},
        {path: 'outcomes', label: 'Outcomes'},
        {path: 'assignees', label: 'Assignees'},
        {path: 'assignees.users', label: 'Users'},
        {path: 'assignees.groups', label: 'Groups'},
        {path: 'assignees.roles', label: 'Roles'},
        {path: 'assignees.expression', label: 'Users from params', widget: ConfigWidget.template},
        {path: 'due', label: 'Due'},
        {path: 'due.seconds', label: 'Due after', widget: ConfigWidget.seconds},
        {path: 'due.until', label: 'Due at', widget: ConfigWidget.timestampMs},
        {path: 'due.param', label: 'Due date from', widget: ConfigWidget.path},
        {path: 'priority', label: 'Priority'},
        {path: 'resultKey', label: 'Result name'},
        {path: 'claim', label: 'Claim required'}
    ];
    public readonly docs = [
        'Gives a task to people: approve, fill in a form or confirm. The process waits until someone completes it.',
        '',
        'The task appears in the inbox of the assignees; nobody named means every user with task rights.',
        '',
        'The answer is stored as *Result name* (default `task`) with `outcome`, `values`, `by` and `at`.',
        '',
        '**Ports:** one per outcome (default `done`), `timeout` with a due time.'
    ].join('\n');
    public readonly ownerOnly = true;

    /**
     * Outcomes of a config.
     * @param {UserTaskConfig} config
     * @returns {TaskOutcome[]}
     */
    public static outcomes(config: UserTaskConfig): readonly TaskOutcome[] {
        return config.outcomes === undefined || config.outcomes.length === 0 ? UserTaskHandler.DEFAULT_OUTCOMES : config.outcomes;
    }

    /**
     * Output ports: one per outcome, timeout with a due time.
     * @param {UserTaskConfig} config
     * @returns {PortDefinition[]}
     */
    public outputs(config: UserTaskConfig): readonly PortDefinition[] {
        const ports: PortDefinition[] = UserTaskHandler.outcomes(config).map((o: TaskOutcome): PortDefinition => ({name: o.id}));

        if (config.due !== undefined) {
            ports.push({name: Ports.TIMEOUT});
        }

        return ports;
    }

    /**
     * Outcome ports: the submission under `resultKey` (outcome, values per form field, by, at); timeout: unchanged.
     * @param {UserTaskConfig} config
     * @param {readonly ParamSpec[]} input
     * @param {string} port
     * @returns {ParamSpec[]}
     */
    public params(config: UserTaskConfig, input: readonly ParamSpec[], port: string): ParamSpec[] {
        if (port === Ports.TIMEOUT || port === Ports.ERROR) {
            return [...input];
        }

        const key = config.resultKey ?? UserTaskHandler.RESULT_KEY;

        return ParamSpecs.set(input,
            {path: key, type: ParamType.object, description: 'Submission of the task'},
            {path: `${key}.outcome`, type: ParamType.string, description: 'Chosen outcome'},
            {path: `${key}.values`, type: ParamType.object, description: 'Form values'},
            ...ParamSpecs.fromForm(config.form, `${key}.values`),
            {path: `${key}.by`, type: ParamType.string, description: 'User id of the person who submitted'},
            {path: `${key}.at`, type: ParamType.date, description: 'Time of the submission'});
    }

    /**
     * Check title, outcomes, form and due.
     * @param {UserTaskConfig} config
     * @returns {UserTaskConfig}
     */
    public compile(config: UserTaskConfig): UserTaskConfig {
        const issues: string[] = [];

        if (config.title.trim() === '') {
            issues.push('title: required');
        }

        const ids = new Set<string>();

        for (const outcome of UserTaskHandler.outcomes(config)) {
            if (!UserTaskHandler.OUTCOME.test(outcome.id)) {
                issues.push(`outcomes: "${outcome.id}" is not a port name (lower case letters, digits, _, -)`);
            } else if (outcome.id === Ports.TIMEOUT || outcome.id === Ports.ERROR) {
                issues.push(`outcomes: "${outcome.id}" is reserved`);
            }

            if (ids.has(outcome.id)) {
                issues.push(`outcomes: "${outcome.id}" is used twice`);
            }

            ids.add(outcome.id);
        }

        if (config.form !== undefined) {
            issues.push(...FormValidator.check(config.form).map((issue: string): string => `form.${issue}`));
        }

        const due = config.due;

        if (due !== undefined && [due.seconds, due.until, due.param].filter((v: unknown): boolean => v !== undefined).length !== 1) {
            issues.push('due: set exactly one of seconds, until, param');
        }

        if (config.resultKey !== undefined && !FormValidator.KEY.test(config.resultKey)) {
            issues.push(`resultKey: "${config.resultKey}" is not a key`);
        }

        if (issues.length > 0) {
            throw new Error(issues.join('; '));
        }

        return config;
    }

    /**
     * Create the task, or check a submission (rerun after the resume).
     * @param {RunContext} ctx
     * @param {Params} params
     * @param {UserTaskConfig} config
     * @returns {StepResult}
     */
    public run(ctx: RunContext, params: Params, config: UserTaskConfig): StepResult {
        const task = ctx.token.resumed?.task;

        if (task === undefined) {
            return this._create(ctx, params, config);
        }

        return this._submit(ctx, params, config, task);
    }

    /**
     * Render the task and wait.
     * @param {RunContext} ctx
     * @param {Params} params
     * @param {UserTaskConfig} config
     * @returns {StepResult}
     * @protected
     */
    protected _create(ctx: RunContext, params: Params, config: UserTaskConfig): StepResult {
        const now = ctx.now();
        const scope: TemplateScope = {
            params: params,
            meta: ctx.process.meta,
            process: {id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant}
        };

        const users = new Set<string>(config.assignees?.users ?? []);

        if (config.assignees?.expression !== undefined) {
            for (const user of TextTemplate.render(config.assignees.expression, scope).split(/[\s,;]+/u)) {
                if (user !== '') {
                    users.add(user);
                }
            }
        }

        const task: TaskInfo = {
            title: TextTemplate.render(config.title, scope),
            outcomes: UserTaskHandler.outcomes(config).map((o: TaskOutcome): TaskOutcome => ({...o})),
            assignees: {users: [...users], groups: [...config.assignees?.groups ?? []], roles: [...config.assignees?.roles ?? []]},
            due: this._due(config, params, now),
            priority: config.priority ?? TaskPriority.normal,
            claim: config.claim !== false,
            created: now
        };

        if (config.description !== undefined) {
            task.description = TextTemplate.render(config.description, scope);
        }

        if (config.form !== undefined) {
            task.form = this._renderForm(config.form, scope);
        }

        return this._wait(task);
    }

    /**
     * Check a submission.
     * @param {RunContext} ctx
     * @param {Params} params
     * @param {UserTaskConfig} config
     * @param {TaskInfo} task
     * @returns {StepResult}
     * @protected
     */
    protected _submit(ctx: RunContext, params: Params, config: UserTaskConfig, task: TaskInfo): StepResult {
        const key = config.resultKey ?? UserTaskHandler.RESULT_KEY;
        const submission = ParamPath.get(params, key);
        const rest = ParamPath.remove(params, key);

        if (submission === null || typeof submission !== 'object' || Array.isArray(submission)) {
            return this._wait({...task, errors: [{key: '', message: 'No submission'}]}, rest);
        }

        const data = submission as Record<string, unknown>;
        const outcome = task.outcomes.find((o: TaskOutcome): boolean => o.id === data.outcome);

        if (outcome === undefined) {
            return this._wait({...task, errors: [{key: '', message: `Unknown outcome "${String(data.outcome)}"`}]}, rest);
        }

        const input = data.values !== null && typeof data.values === 'object' && !Array.isArray(data.values) ? data.values as Record<string, unknown> : {};
        let values: Record<string, unknown> = {};
        let errors: TaskFieldError[] = [];

        if (task.form !== undefined) {
            const checked = FormValidator.validate(task.form, input, {required: outcome.validate !== false});

            values = checked.values;
            errors = checked.errors;
        }

        if (errors.length > 0) {
            return this._wait({...task, errors: errors}, rest);
        }

        return Step.next(outcome.id, ParamPath.set(rest, key, {
            outcome: outcome.id,
            values: values,
            by: typeof data.by === 'string' ? data.by : null,
            at: typeof data.at === 'number' ? data.at : ctx.now()
        }));
    }

    /**
     * Wait for the submission.
     * @param {TaskInfo} task
     * @param {Params} params new params (omitted = unchanged)
     * @returns {StepResult}
     * @protected
     */
    protected _wait(task: TaskInfo, params?: Params): StepResult {
        const shown = {...task};

        if (shown.errors?.length === 0) {
            delete shown.errors;
        }

        return Step.wait({
            event: UserTaskHandler.EVENT,
            rerun: true,
            ...task.due === null ? {} : {until: task.due, timeoutPort: Ports.TIMEOUT},
            ...params === undefined ? {} : {params: params},
            task: shown
        });
    }

    /**
     * Form with rendered defaults.
     * @param {FormSpec} form
     * @param {TemplateScope} scope
     * @returns {FormSpec}
     * @protected
     */
    protected _renderForm(form: FormSpec, scope: TemplateScope): FormSpec {
        return {
            fields: form.fields.map((field) => {
                const rendered = {...field, label: TextTemplate.render(field.label, scope)};

                if (field.help !== undefined) {
                    rendered.help = TextTemplate.render(field.help, scope);
                }

                if (field.default !== undefined) {
                    rendered.default = TextTemplate.value(field.default, scope);
                }

                return rendered;
            })
        };
    }

    /**
     * Due time (Unix ms) or null.
     * @param {UserTaskConfig} config
     * @param {Params} params
     * @param {number} now
     * @returns {number|null}
     * @protected
     */
    protected _due(config: UserTaskConfig, params: Params, now: number): number | null {
        const due = config.due;

        if (due === undefined) {
            return null;
        }

        if (due.seconds !== undefined) {
            return now + (due.seconds * 1000);
        }

        if (due.until !== undefined) {
            return due.until;
        }

        if (due.param !== undefined) {
            const value = ParamPath.get(params, due.param);
            const ms = typeof value === 'string' ? Date.parse(value) : value;

            if (typeof ms === 'number' && Number.isFinite(ms)) {
                return ms;
            }

            throw new Error(`UserTask: due param "${due.param}" is not a date`);
        }

        return null;
    }

}