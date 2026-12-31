import { FormValidator } from '../Model/FormValidator.js';
import { SchemaUserTaskConfig, TaskPriority, ParamType, ConfigWidget } from '../Schemas/index.js';
import { ParamSpecs } from '../Runtime/ParamSpecs.js';
import { ParamPath } from '../Runtime/ParamPath.js';
import { Ports } from '../Runtime/Ports.js';
import { Step } from '../Runtime/StepResult.js';
import { TextTemplate } from '../Runtime/TextTemplate.js';
export class UserTaskHandler {
    static EVENT = 'task';
    static RESULT_KEY = 'task';
    static DEFAULT_OUTCOMES = [{ id: 'done', label: 'Done', style: 'primary' }];
    static OUTCOME = /^[a-z][a-z0-9_-]*$/u;
    type = 'UserTask';
    version = 1;
    category = 'human';
    description = 'A person approves, fills in a form or confirms; continues on the chosen outcome';
    configSchema = SchemaUserTaskConfig;
    configHints = [
        { path: 'title', label: 'Title', widget: ConfigWidget.template },
        { path: 'description', label: 'Description', widget: ConfigWidget.templateText },
        { path: 'form', label: 'Form' },
        { path: 'outcomes', label: 'Outcomes' },
        { path: 'assignees', label: 'Assignees' },
        { path: 'assignees.users', label: 'Users' },
        { path: 'assignees.groups', label: 'Groups' },
        { path: 'assignees.roles', label: 'Roles' },
        { path: 'assignees.expression', label: 'Users from params', widget: ConfigWidget.template },
        { path: 'due', label: 'Due' },
        { path: 'due.seconds', label: 'Due after', widget: ConfigWidget.seconds },
        { path: 'due.until', label: 'Due at', widget: ConfigWidget.timestampMs },
        { path: 'due.param', label: 'Due date from', widget: ConfigWidget.path },
        { path: 'priority', label: 'Priority' },
        { path: 'resultKey', label: 'Result name' },
        { path: 'claim', label: 'Claim required' }
    ];
    docs = [
        'Gives a task to people: approve, fill in a form or confirm. The process waits until someone completes it.',
        '',
        'The task appears in the inbox of the assignees; nobody named means every user with task rights.',
        '',
        'The answer is stored as *Result name* (default `task`) with `outcome`, `values`, `by` and `at`.',
        '',
        '**Ports:** one per outcome (default `done`), `timeout` with a due time.'
    ].join('\n');
    ownerOnly = true;
    static outcomes(config) {
        return config.outcomes === undefined || config.outcomes.length === 0 ? UserTaskHandler.DEFAULT_OUTCOMES : config.outcomes;
    }
    outputs(config) {
        const ports = UserTaskHandler.outcomes(config).map((o) => ({ name: o.id }));
        if (config.due !== undefined) {
            ports.push({ name: Ports.TIMEOUT });
        }
        return ports;
    }
    params(config, input, port) {
        if (port === Ports.TIMEOUT || port === Ports.ERROR) {
            return [...input];
        }
        const key = config.resultKey ?? UserTaskHandler.RESULT_KEY;
        return ParamSpecs.set(input, { path: key, type: ParamType.object, description: 'Submission of the task' }, { path: `${key}.outcome`, type: ParamType.string, description: 'Chosen outcome' }, { path: `${key}.values`, type: ParamType.object, description: 'Form values' }, ...ParamSpecs.fromForm(config.form, `${key}.values`), { path: `${key}.by`, type: ParamType.string, description: 'User id of the person who submitted' }, { path: `${key}.at`, type: ParamType.date, description: 'Time of the submission' });
    }
    compile(config) {
        const issues = [];
        if (config.title.trim() === '') {
            issues.push('title: required');
        }
        const ids = new Set();
        for (const outcome of UserTaskHandler.outcomes(config)) {
            if (!UserTaskHandler.OUTCOME.test(outcome.id)) {
                issues.push(`outcomes: "${outcome.id}" is not a port name (lower case letters, digits, _, -)`);
            }
            else if (outcome.id === Ports.TIMEOUT || outcome.id === Ports.ERROR) {
                issues.push(`outcomes: "${outcome.id}" is reserved`);
            }
            if (ids.has(outcome.id)) {
                issues.push(`outcomes: "${outcome.id}" is used twice`);
            }
            ids.add(outcome.id);
        }
        if (config.form !== undefined) {
            issues.push(...FormValidator.check(config.form).map((issue) => `form.${issue}`));
        }
        const due = config.due;
        if (due !== undefined && [due.seconds, due.until, due.param].filter((v) => v !== undefined).length !== 1) {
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
    run(ctx, params, config) {
        const task = ctx.token.resumed?.task;
        if (task === undefined) {
            return this._create(ctx, params, config);
        }
        return this._submit(ctx, params, config, task);
    }
    _create(ctx, params, config) {
        const now = ctx.now();
        const scope = {
            params: params,
            meta: ctx.process.meta,
            process: { id: ctx.process.id, workflow: ctx.process.workflow, version: ctx.process.version, tenant: ctx.process.tenant }
        };
        const users = new Set(config.assignees?.users ?? []);
        if (config.assignees?.expression !== undefined) {
            for (const user of TextTemplate.render(config.assignees.expression, scope).split(/[\s,;]+/u)) {
                if (user !== '') {
                    users.add(user);
                }
            }
        }
        const task = {
            title: TextTemplate.render(config.title, scope),
            outcomes: UserTaskHandler.outcomes(config).map((o) => ({ ...o })),
            assignees: { users: [...users], groups: [...config.assignees?.groups ?? []], roles: [...config.assignees?.roles ?? []] },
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
    _submit(ctx, params, config, task) {
        const key = config.resultKey ?? UserTaskHandler.RESULT_KEY;
        const submission = ParamPath.get(params, key);
        const rest = ParamPath.remove(params, key);
        if (submission === null || typeof submission !== 'object' || Array.isArray(submission)) {
            return this._wait({ ...task, errors: [{ key: '', message: 'No submission' }] }, rest);
        }
        const data = submission;
        const outcome = task.outcomes.find((o) => o.id === data.outcome);
        if (outcome === undefined) {
            return this._wait({ ...task, errors: [{ key: '', message: `Unknown outcome "${String(data.outcome)}"` }] }, rest);
        }
        const input = data.values !== null && typeof data.values === 'object' && !Array.isArray(data.values) ? data.values : {};
        let values = {};
        let errors = [];
        if (task.form !== undefined) {
            const checked = FormValidator.validate(task.form, input, { required: outcome.validate !== false });
            values = checked.values;
            errors = checked.errors;
        }
        if (errors.length > 0) {
            return this._wait({ ...task, errors: errors }, rest);
        }
        return Step.next(outcome.id, ParamPath.set(rest, key, {
            outcome: outcome.id,
            values: values,
            by: typeof data.by === 'string' ? data.by : null,
            at: typeof data.at === 'number' ? data.at : ctx.now()
        }));
    }
    _wait(task, params) {
        const shown = { ...task };
        if (shown.errors?.length === 0) {
            delete shown.errors;
        }
        return Step.wait({
            event: UserTaskHandler.EVENT,
            rerun: true,
            ...task.due === null ? {} : { until: task.due, timeoutPort: Ports.TIMEOUT },
            ...params === undefined ? {} : { params: params },
            task: shown
        });
    }
    _renderForm(form, scope) {
        return {
            fields: form.fields.map((field) => {
                const rendered = { ...field, label: TextTemplate.render(field.label, scope) };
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
    _due(config, params, now) {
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
//# sourceMappingURL=UserTaskHandler.js.map