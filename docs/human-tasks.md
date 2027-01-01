# Human tasks, inbox and dashboards — concept (draft 2026-12-30)

People take part in a process: they approve, fill in a form, read an info, pick a value. They see their work in an
inbox, start workflows they may start and follow their processes on a dashboard. This was the strength of the PHP
original (dialog entries, responsible users, percent, "my processes", start permissions, dashboard) and is the
weak spot of many visual workflow tools (a form trigger and "wait for form" only, no task list).

This document fixes the model and splits the work over the projects:

| Project | Role here |
|---|---|
| **flowtree** (core) | task entry, form spec + validation, text templates, task info on a waiting token |
| **flowtree-node** | participants (role, groups), task index, task API, start permissions, events, pages |
| **bambooo** (admin UI framework) | generic DOM building blocks: form renderer, validation, file input, bell, dashboard grid, … |
| **jsNGraph** (visual library) | charts and visual widgets: KPI with trend, run timeline; existing donut / time series |

Status: decided 2026-12-30 (section 7). H1 implemented (2026-12-30): schemas `Workflow/Form` + `Process/Task`,
`TokenWait.task` / `WaitSpec.task`, `UserTaskConfig`; `FormValidator` (`src/Model`), `TextTemplate`, `UserTask` handler
(`ownerOnly`); the rerun sees the previous wait as `ctx.token.resumed`, so a stale result of an earlier task in the
params is never taken as a submission. Tests: `tests/unit/UserTask.test.ts`.
H2 implemented in bambooo (2026-12-30): field validation on FormGroup, `onChange` for Input/Textarea, FileInput,
FormRenderer (`FormFieldSpec` = the field types of 2.3), FormDialog, EmptyState, Toast; described in bambooo
`doc/forms.md`.
H3 implemented in flowtree-node (2026-12-30, branch `feature/human-tasks`): role `user`, rights `task_work` /
`task_admin` / `workflow_start` (start permissions follow in H6), groups (`group/*` API, tables `user_group`,
`user_group_member`), `task` + `task_candidate` kept by `TaskIndex` (store hook in the save transaction), task API,
WebSocket `task` events, integration tests. Deviations from 3.2/3.3/3.5:
- task id: a UUID with the unique key (process, token, `TaskInfo.created`) — one token can wait for several user
  tasks one after the other (loops, chains), and rows are kept for the audit.
- a submission is first reserved on the row (`outcome`, `completed_by`) and the process resumed; the index marks the
  row `done` when the token left the task, clears the reservation when the entry rejected it (waits again with
  errors), `expired` when the due time passed, otherwise `cancelled`.
- no candidates = every user with `task_work`; a claimed task is only visible to its claimer (and `task_admin`).
- `task` events carry no candidate keys (nothing about who may see it): every client with `task_work` gets them and
  reloads its counts / lists; process and workflow events need `process_read` (the event socket now accepts every
  role).
H4 implemented in flowtree-node (2026-12-31, branch `feature/task-inbox`, bambooo pinned to the H2 commit): page
Inbox (mine / queue / all for `task_admin`, finished switch, overdue first, live), task panel (form via bambooo
FormRenderer, claim / release, one button per outcome, server errors at the fields), navbar bell (count of mine +
queue, red when overdue, dropdown of the newest), card "Tasks" in the process detail, the user task in the graph badge
tooltip, groups card on the users page, and a `UserTask` config form in the editor (task, assignees, due, outcomes,
field list with preview, "Edit as JSON"; unknown keys are kept). A user with role `user` sees only the Inbox.
Deviations from section 4:
- the bell dropdown and the inbox list are built in flowtree-node; bambooo NotificationBell / ActionList follow with
  the H7 polish and replace them then.
- graph node: no person badge yet (jsNGraph status info has only `message`); the waiting task is named in the
  tooltip. A badge icon option belongs to the H7 jsNGraph round.
- assignee users and groups are typed as comma separated names: editors have no right to list users or groups
  (`user_admin`); a picker follows when there is a read-only name list.
H5 implemented (2026-12-31): bambooo `FormDesigner` (field list, properties by type, options, `visibleIf`, problems
check, live preview) and `VtsSchemaForm` (the config-form generator of flowtree-node, moved with its field classes as
`SchemaField*`), documented in bambooo `doc/forms.md`; flowtree-node uses the designer for the form of the `UserTask`
dialog and `VtsSchemaForm` for all other entry configs (its own `Workflow/Config/ConfigField*` are gone). The
designer offers every field type except `file` (needs the file storage of a later phase).
H6 implemented (2026-12-31): flowtree `StartConfig` (`form`, `description`) on the `Start` entry, the form checked at
compile time; flowtree-node table `workflow_permission` (user / group / role, `start` / `read`), column
`process.started_by` (from `meta.startedBy`), `start/*` API (`list`, `run` with `FormValidator`, `processes`),
`workflow/permissions` + `permissionsave`, page Home (my tasks with counts, start a workflow with the start form, my
processes), `Start` config form with the bambooo FormDesigner; integration tests `Start.test.ts`. Deviations from
3.4 / 4:
- permissions have their own dialog (Workflows list menu, editor toolbar) instead of the settings dialog: they are not
  part of the versioned definition and apply at once.
- no permission = only users with `process_control` may start (they may start every workflow anyway); `read` shows
  all root processes of the workflow on Home.
- the start page is the card "Start a workflow" on Home, not an own page; Home is built from cards, the bambooo
  DashboardGrid / StatTile / ActionList follow in H7.
- only the start page checks the start form; API, schedules and sub-workflows pass their params unchecked.
- participants without `process_read` see status and open tasks of their processes, no detail page.
H7 implemented (2026-12-31): jsNGraph `TrendStat` (number, delta vs. the period before, sparkline) and a badge `icon`
on the node status (`person` while a user task waits; recorded and replayed); bambooo `StatTile`, `DashboardGrid`
(S / M / L cells, drag + buttons, layout callback), `ActionList`, `NotificationBell` and the i18n of its v2
components (`Lang.t` by English source text, `LangPack`, `BAMBOOO_TEXTS_DE`); flowtree-node: bell, inbox list and
Home on these components, Home and the operator dashboard as editable grids (layout per user in the browser),
`node/stats` (processes started / ended / failed and tasks done per day, the period before, average task time), and
the whole UI in English and German (language menu in the navbar). Deviations from section 4:
- days of the statistics are 24 h buckets back from now, not calendar days (no time zone on the server); processes
  count sub-processes too.
- the layout is kept in localStorage, not on the server: it follows the browser, not the user account.
- server messages stay English, except the form field errors of the start / task forms.
H8 implemented (2026-12-31): jsNGraph `RunTimeline` (chart: a lane per token, bars per step, waiting hatched, failed
red, idle gaps squeezed with their real length marked, replay cursor, hover / click / seek) with the pure
`RunTimelineLayout`, and `WorkflowRun.fromSteps` (step records → replay events); flowtree-node card "Run timeline" in
the process detail: trace records → steps (`Process/RunSteps`), replay in the graph synced with the timeline.
Deviations from section 5.2:
- the timeline and the replay share one squeezed time axis (gaps without a running step over 1.5 s are cut; a
  waiting step spans its gap), so the axis labels show real time and are not evenly spaced.
- it needs run data (`settings.trace` `steps` or `params`); without trace the card says so.

## 1. User stories

1. As a **clerk** I see my open tasks (assigned to me, to my groups or my role), open one, fill in the form and choose
   an outcome (e.g. *approve* / *reject*); the process continues on that outcome.
2. As a **team member** I take (claim) a task from a group queue so others do not work on it; I can give it back.
3. As a **requester** I start a workflow I am allowed to start, with a start form, and follow its progress.
4. As an **operator** I see overdue tasks, reassign them and see who did what (audit).
5. As a **designer** I add a task to a workflow, define its form, assignees, outcomes and due time in the editor and
   preview the form.
6. As an **admin** I see a dashboard: processes per status, runs over time, failures, open/overdue tasks.

## 2. Core model (flowtree)

### 2.1 A task is a waiting token

No new execution concept: a task is a token stopped with reason `wait` on a `UserTask` entry, waiting for the event
`task`. Everything the runtime already does applies: persistence, timeouts (`timeoutPort`), cancel, adopt, trace,
run data.

```
UserTask runs ──► Step.wait({event: 'task', rerun: true, task: TaskInfo})      token stopped (wait)
                                                                                │  server indexes token.wait.task
user submits  ──► engine.resume(process, 'task', {[resultKey]: submission}, token)
UserTask runs again ──► validate submission against the form
                         ├─ valid   → emit port <outcome> with params[resultKey] = {outcome, values, by, at}
                         └─ invalid → wait again, task.errors set (the user sees the messages)
due passed (while waiting) ──► port timeout
```

`rerun: true` exists already (`WaitSpec.rerun`): the entry runs again after the resume, so **validation is done by the
handler**. The server checks too, which gives fast feedback to the user. The rerun also makes it federation safe:
whoever runs the entry decides.

### 2.2 Entry `UserTask` (basic entry, category `human`)

Config (vts schema `UserTaskConfig`):

| Key | Meaning |
|---|---|
| `title` | text template, e.g. `Approve order {{params.order.id}}` |
| `description` | text template (plain text with line breaks; Markdown later) |
| `form` | `FormSpec` (2.3), optional — no form = confirm / info task |
| `outcomes` | `[{id, label, style?: primary/success/danger/secondary, validate?: boolean}]`, default `[{id: 'done'}]`; each outcome is an output port; `validate: false` skips required checks (e.g. *reject*) |
| `assignees` | `{users?: string[], groups?: string[], roles?: string[], expression?: template}` — candidates; the expression yields user names from params (e.g. `{{params.manager}}`) |
| `due` | `{seconds?} \| {until?} \| {param?}` → output port `timeout` when it passes |
| `priority` | `low` / `normal` / `high` |
| `resultKey` | where the submission lands in the params, default `task` |
| `claim` | `true` (default): a candidate must claim before submitting when there are several candidates |

Presets in the editor palette instead of more types: **Approval** (outcomes approve/reject, comment field),
**Form** (fields + outcome done), **Info** (no fields, outcome ok), **Confirm** (yes/no).

The handler resolves templates and assignee expressions **when the task is created** and puts the result into the
wait (`TaskInfo`, 2.4). The server never runs entry code to show a task.

### 2.3 Form spec (`FormSpec`, vts schema in flowtree)

```ts
type FormSpec = {
    fields: FormField[];
};

type FormField = {
    key: string;                              // path in values (a.b allowed)
    type: 'text' | 'textarea' | 'number' | 'boolean' | 'date' | 'datetime' | 'select' | 'multiselect'
        | 'user' | 'info' | 'file';           // 'file' in a later phase (storage, 7.)
    label: string;
    help?: string;
    required?: boolean;
    default?: unknown;                        // strings are templates ({{params.x}})
    options?: {value: string; label: string}[];   // select / multiselect
    min?: number; max?: number;               // number, text length, date (unix ms)
    pattern?: string;                         // text, a RegExp source
    readOnly?: boolean;                       // shown, not editable (e.g. data from the process)
    visibleIf?: {key: string; equals: unknown};   // simple condition, no code
};
```

Why an own spec and not the vts schema description (`describe()`) that entry configs use: a task form needs labels,
help, options with labels, defaults from the process, read-only display fields and simple conditions — a designer
edits it in the UI. A `FormSpec` is plain JSON (round-trips, diffable), and flowtree compiles it to a vts schema for
validation.

- `FormValidator` (flowtree, pure): `validate(spec, values) → {ok, values (coerced), errors: {key, message}[]}`; used
  by the handler (authoritative), the server (fast feedback) and tests. Hidden fields (`visibleIf` false) are not
  required and are dropped from the values.
- `TextTemplate` (flowtree, pure): `{{params.a.b}}`, `{{meta.x}}`, `{{process.id}}`; no code, no loops; missing
  values render empty; used by `title`, `description`, `default`, assignee expressions.

### 2.4 `TaskInfo` on the waiting token

`WaitSpec` and `TokenWait` get an optional `task`:

```ts
type TaskInfo = {
    title: string;                            // rendered
    description?: string;                     // rendered
    form?: FormSpec;                          // defaults rendered
    outcomes: {id: string; label: string; style?: string; validate?: boolean}[];
    assignees: {users: string[]; groups: string[]; roles: string[]};   // resolved
    due: number | null;                       // unix ms
    priority: 'low' | 'normal' | 'high';
    claim: boolean;
    errors?: {key: string; message: string}[];   // of the last rejected submission
    created: number;                          // unix ms
};
```

This is everything a task UI shows. **The task view never exposes the process params**; data the user should see is
put into the form as `readOnly` / `info` fields. This keeps the data a participant sees under the designer's control.

### 2.5 Process progress (later phase)

`EntrySettings.progress?: {percent?: number; label?: string}`: when the entry runs, `state.meta.progress` is set.
The process list and the user's "my processes" show it (the "percent" and step name of the PHP original).

## 3. flowtree-node

### 3.1 Participants

- New role **`user`** (participant): sees and works on own tasks, starts workflows they may start, sees their own
  processes. No access to editors, credentials, peers, plugins.
- **Groups**: tables `user_group` and `user_group_member` (migrations), managed on the Users page; a user is in any
  number of groups.
- Rights: `task_work` (all roles), `task_admin` (operator and up: all tasks, reassign), `workflow_start` (checked
  against the start permissions, 3.4).

### 3.2 Task index

`MariaDbProcessStore.save()` already indexes the tokens (`process_token`). It also syncs table **`task`** from the
tokens whose `wait.task` is set:

| Column | |
|---|---|
| `id` | `<processId>/<tokenId>` |
| `process_id`, `token_id`, `entry_id`, `workflow_id`, `tenant` | |
| `title`, `priority`, `due`, `created` | from `TaskInfo` (for lists without loading the state) |
| `status` | `open`, `claimed`, `done`, `cancelled`, `expired` |
| `claimed_by`, `claimed_at` | claim lives here (not in the process state) |
| `completed_by`, `completed_at`, `outcome` | audit |

Plus `task_candidate (task_id, kind user/group/role, value)` for the inbox query
(`… WHERE kind='user' AND value=:me OR kind='group' AND value IN (:groups) OR kind='role' AND value=:role`).
A task row whose token is gone becomes `done` (submitted), `cancelled` (process/token cancelled) or `expired`
(timeout port taken); rows are kept for the audit and cleaned with the process.

### 3.3 Task API (schemas first, `schemas/src/Routes/Task.ts`)

| Route | |
|---|---|
| `task/list` | `{scope: mine \| queue \| all, status?, workflow?, overdue?, offset, limit}` → list items (no form) |
| `task/get` | `{id}` → `TaskInfo` + status/claim; only for candidates, the claimer and `task_admin` |
| `task/claim`, `task/release` | optimistic: claim fails when someone else holds it |
| `task/submit` | `{id, outcome, values}` → `FormValidator` (errors back without touching the process) → `engine.resume(process, 'task', {[resultKey]: {outcome, values, by, at}}, token)`; a second submit of the same task → "already done" |
| `task/assign` | `task_admin`: set candidates / claimer |
| `task/count` | open tasks for the bell (mine + my queues, overdue) |

The submission is checked against the stored `TaskInfo` (outcome exists, values match the form), the user must be a
candidate or the claimer; `by` is the user id from the session, never from the request.

### 3.4 Starting workflows

- Start permissions per workflow in flowtree-node (not in the core definition, which knows no users): table
  `workflow_permission (workflow_id, kind user/group/role, value, right start/read)`; edited in the workflow
  settings dialog of flowtree-node.
- Start form: the `Start` entry gets an optional `form` (`FormSpec`); the "Start" page renders it and passes the
  values as params. (Format 1 had start users/groups on its start entry — same idea, outside the definition.)

### 3.5 Events, federation, cleanup

- Web socket event `task` (`created`, `updated`, `done`, with the candidate keys) → the bell and the inbox update live
  for the users concerned.
- A `UserTask` always runs on the owner node of the process (placement `local`, not remote-able): tasks live where
  the users are.
- Notification by mail: later, as a plugin entry (`Notify`) after a `UserTask`, or a node option "mail on new task".

## 4. Frontend (flowtree-node)

| Page / part | Content | Built from |
|---|---|---|
| **Home** (role user) | my open tasks, workflows I may start, my processes with progress | bambooo DashboardGrid, StatTile, ActionList |
| **Inbox** | list (mine / queue, overdue first) + task panel: description, form, outcome buttons; claim / release | bambooo ActionList, FormRenderer, EmptyState |
| **Navbar bell** | count of open + overdue tasks, dropdown of the newest, live | bambooo NotificationBell |
| **Start page** | workflows I may start, start form | FormRenderer |
| **Editor** | `UserTask` dialog: assignees, outcomes, due, **form designer** (field list with preview) | bambooo FormDesigner + FormRenderer |
| **Process detail** | card "Tasks" (open/done, who, when, outcome); graph node shows a person badge while waiting | existing + jsNGraph node status |
| **Dashboard** (operator/admin) | processes per status (donut), runs over time, failures, open/overdue tasks, avg. task time | jsNGraph DonutChart, TimeSeriesChart/BarChart, TrendStat; bambooo grid |
| **Process run timeline** | steps of a run over real time per token (from the run data) | jsNGraph RunTimeline (new) |

## 5. Framework split

### 5.1 bambooo (generic, v2, `src/v2/Base/Content/...`)

What exists and is reused: inputs (Input with date/datetime/time, Textarea, Select, Multiple, Switch, CheckBox,
Radio), Form/FormGroup/FormRow, ModalDialog, DialogConfirm/Info, Card, NavTab, Badge, InfoBox/SmallBox, Progressbar,
Timeline, DescriptionList, SidebarMenuItemBadge, DropzoneUpload, CrudTable.

New (all generic, nothing flowtree specific):

| Component | Purpose |
|---|---|
| **Field validation** on FormGroup/inputs | `setError(message)` / `clearError()` (`is-invalid` / `invalid-feedback`), required marker; `onChange` for Input and Textarea |
| **FormRenderer** | form from a field spec (port + extension of the v1 `SchemaForm`): the field types of 2.3, `visibleIf`, read-only, `getValues()`, `setErrors()`, `onChange`; the spec type is bambooo's own (`FormFieldSpec`), flowtree-node maps `FormSpec` 1:1 |
| **VtsSchemaForm** | the config-form generator of flowtree-node (`Workflow/Config/*`, vts `describe()` → fields) moved into bambooo, on top of FormRenderer |
| **FormDesigner** | field list editor (add / order / edit fields, options, conditions) with live preview; emits a field spec |
| **FileInput** | plain `<input type=file>` → `File`s (size/type limits), no Dropzone needed |
| **FormDialog** | ModalDialog hosting a FormRenderer, validates on save, resolves a Promise with the values |
| **NotificationBell** | navbar item with count badge and dropdown list |
| **ActionList** | list of items with title, subtitle, badges, due/age, actions (inbox, "my processes") |
| **EmptyState** | icon, text, action |
| **StatTile** | KPI frame (value, label, trend slot, link); hosts a jsNGraph widget when given |
| **DashboardGrid** | responsive CSS grid of cards; reorder by drag, sizes S/M/L, layout persisted through a callback |
| **Toast** | standalone toast service (today only `BasePage._toast`) |

### 5.2 jsNGraph

Reused: `DonutChart`, `StatList`, `TimeSeriesChart`, `BarChart`/`AreaChart`, rect `Sparkline`, `CalendarSkyline`
(activity per day), `WorkflowEditor` status/badges, `WorkflowReplay`.

New:

| Component | Module | Purpose |
|---|---|---|
| **TrendStat** | `widget` | big number + delta vs. previous period + sparkline (KPI tile content) |
| **RunTimeline** | `chart` | real-time Gantt/waterfall of steps per token (lanes), from `WorkflowRunEvent[]` or start/end items; hover = step, click = event; synced with `WorkflowReplay` time |
| `WorkflowRun.fromSteps()` | `workflow` | helper: step records (entry, start, duration, status) → `WorkflowRunEvent[]` for replay |

The existing `GanttTimeline` works in whole days: fine later for planning human work over days, not for step
timelines. `HandoffLanes` (lanes per person with approval steps) can show "who did what" of one process.

### 5.3 flowtree (core)

`FormSpec` schema, `FormValidator`, `TextTemplate`, `UserTaskHandler` (+ config schema), `WaitSpec.task` /
`TokenWait.task` (`TaskInfo`), later `EntrySettings.progress`. Runtime dependencies stay `vts` only.

### 5.4 Not touched

figtree (only used), vts.

## 6. Phases

| # | Project(s) | Deliverable | Depends on |
|---|---|---|---|
| H1 | flowtree | FormSpec, FormValidator, TextTemplate, UserTask, TaskInfo on the wait; tests (create → submit valid/invalid → outcome port, timeout, cancel, reject without required) | — |
| H2 | bambooo | field validation, FormRenderer, FileInput, FormDialog, EmptyState, Toast; jest tests + preview | — |
| H3 | flowtree-node | role `user`, groups, `task` index + sync, task API, rights, `task` events; integration tests | H1 |
| H4 | flowtree-node | Inbox, bell, task panel, process-detail task card, UserTask dialog (assignees/outcomes/due + simple field list) | H2, H3 |
| H5 | bambooo + flowtree-node | FormDesigner with preview; VtsSchemaForm moved into bambooo | H2, H4 |
| H6 | flowtree-node | start permissions, start form, Home page for role user | H3, H4 |
| H7 | jsNGraph + bambooo + flowtree-node | TrendStat, StatTile, DashboardGrid, ActionList, NotificationBell polish; dashboards | H2 |
| H8 | jsNGraph + flowtree-node | RunTimeline + replay from run data in the process detail | run data (done) |
| later | | file fields (storage), mail notification, progress (2.5), delegation/substitutes, escalation, calendar view | |

H1, H2, H7 and H8 can run in parallel; each framework change is released (commit + push) before flowtree-node pins it.

## 7. Decisions (2026-12-30)

1. **Form spec**: own `FormSpec` (2.3), compiled to vts for validation.
2. **Participants**: new role `user` + groups.
3. **Files** in forms: later phase; the field type `file` is reserved now.
4. **Claim**: required when a task has several candidates.
5. **Descriptions**: plain text first, Markdown with a sanitizer later.
6. **bambooo documentation**: its CLAUDE.md asks for Synaipse notes; while that MCP server is not connected in these
   sessions, bambooo changes are documented in the bambooo repo (CLAUDE.md / docs) and noted for Synaipse later.

## 8. Security notes

- Task views show only `TaskInfo` (rendered by the handler), never the process params or global data.
- Submissions: user from the session, candidate/claimer check, outcome and values checked against the stored task
  (server) and again by the handler (rerun) — a manipulated client cannot skip required fields or pick a port that
  is not an outcome.
- Templates have no code (paths only); rendered values are text, the UI escapes them (bambooo builds elements with
  `text()`/`attr()`).
- Audit: `completed_by` / `completed_at` / `outcome` in `task`, and the trace (run data) records the step.
