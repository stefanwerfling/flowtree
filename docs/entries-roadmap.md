# Entries roadmap: more building blocks for workflows

Status: E1–E6 done (2027-01-01). Stages executed in order. Each entry lists where it goes: **core** (flowtree,
browser safe, no dependencies beyond `vts`), **node** (flowtree-node, needs the server: store, HTTP, credentials,
users) or **plugin** (flowtree-node entry plugin, may run isolated).

## 1. Today

15 entry types: Start, End, NoOp, Condition, Equal, Switch, Split, Join, Wait, SubWorkflow (flow), Set, FieldTo,
Aggregate (data), UserTask (human), HttpRequest (plugin). A process starts only by hand (start page, editor) or
through the API. The palette knows five groups (trigger, flow, data, human, integration), the node picker sorts them
alphabetically.

## 2. References

**PHP original (format 1)** — 20 groups, by subject:

| Group | Entries |
|---|---|
| base | start / end, counter, text part, field builder, param builder, field to, global data, include, max try, timeout, trigger, debug, breakpoint, switch, equal, query, text like |
| date | calculate (add / subtract), info (parts, weekday, holiday) |
| math | calculate a formula (`15 + 18 * (4+8)`), error port on invalid formulas |
| json | add, list, set, set param, to params |
| file | read, write, list, delete, rename, size, temp name, exists, is dir |
| mail | send, account, list, move, eml, files |
| net | HTTP request (with URL encoding) |
| print | PDF, IPP printer |
| dialog | form, confirm, select, info, file, PDF / video view |
| process | create process, owner, field of a process, is running |
| script | PHP script |
| apps | address book, calendar, infolog, project manager, timesheet, notifications, users / groups |

Triggers: a **trigger entry** reacts to events of an app (e.g. an infolog saved) and passes its fields as params;
**cronjobs** per workflow start entry create processes on a schedule (with automatic clean-up of old processes).

**Visual workflow tools** — a typical node picker asks "What triggers this workflow?" first (manually, on a schedule, on webhook call, on form
submission, when executed by another workflow, on app event, other: error trigger, email IMAP, local file ...), then
"What happens next?" with the groups AI, Action in an app, **Data transformation** (popular: Edit Fields, Code,
Date & Time; add or remove items: Filter, Remove Duplicates, Split Out, Limit; combine: Summarize, Aggregate, Merge;
convert: HTML, Markdown, XML, Crypto, files), **Flow** (If, Filter, Loop Over Items, Merge, Switch, Compare Datasets,
Sub-workflow, Stop and Error, Wait), **Core** (HTTP Request, Webhook, Code, Respond to Webhook, Execute Command, FTP,
No Op ...) and **Human review** (send and wait for a response). Details used below: the Schedule Trigger holds a list
of rules (every N seconds / minutes / hours, daily, weekly with weekdays, monthly with a day, or cron) in a timezone;
the Webhook has a path (with `:params`), a method, auth (none / header / basic / JWT) and a response mode
(immediately / when the last entry finishes / by a Respond to Webhook entry); Date & Time is one entry with
operations (add, subtract, extract part, format, current date, time between, round); Send Email uses a reusable SMTP
credential; the Code node runs once for all items or once per item with a timeout, without file system or network.

## 3. Groups and where the entries go

The rule of `docs/architecture.md` §1: flowtree holds the **basic entries** — those that work on params, time and
the engine alone, in any TypeScript host and in the browser. Everything that needs a server (HTTP routes, users,
shared store) is built into **flowtree-node**; integrations with outside systems (mail server, database, code
sandbox) are **flowtree-node plugins** like HttpRequest, so they can run isolated and stay optional.

One category key per entry type (`EntryHandler.category`, `EntryCategories`), shown in this order in the palette and
the node picker; start entries are listed under "Triggers" whatever their category. Labels are translated in the node UI.

| Key | Label | core (flowtree) | node (built in) | plugin |
|---|---|---|---|---|
| `trigger` | Triggers | Start, **Schedule**, **ErrorTrigger** | **Webhook** | |
| `flow` | Flow | Condition, Switch, Equal, Split, Join, Wait, SubWorkflow, End, NoOp, **StopError**, **Counter** (per process), **MaxTry**, **Anchor**, **Jump**, **Debug** | **Counter** across processes | |
| `data` | Fields | Set, FieldTo, Aggregate, **Fields** (rename / remove / keep), **Json**, **GlobalData** | | |
| `list` | Lists | **Filter**, **Sort**, **Limit**, **Unique** | | |
| `text` | Text | **Text** (part between, replace, case, trim, regex match / extract, split / join) | | |
| `date` | Date & time | **DateTime** (now, add, subtract, format, parts, between, round, weekday / holiday info) | | |
| `math` | Math | **Calculate** (formula with params, no code) | | |
| `human` | People | UserTask | | |
| `message` | Messages | | **Notify** (bell of users / groups / roles) | **SendEmail** (SMTP) |
| `integration` | Integration | | **RespondWebhook** | HttpRequest, **Sql** |
| `code` | Code | | | **Code** (JavaScript in a worker) |

## 4. Stages

### E1 — groups and triggers

- core: category order and keys (`EntryCategories`), `Schedule` and `ErrorTrigger` start entries (config checked by
  the compiler: rules, cron syntax, time zone), `ProcessTriggers` in the ProcessEngine: registers the triggers of the
  latest versions on deploy, `tick()` starts due schedules (missed runs dropped), a failed process starts the
  ErrorTriggers of other workflows of its tenant.
- node: a cluster-exclusive job calls `triggers.tick()` every second, the trigger entries of all latest versions are
  registered at start and on every new version (cluster event); built-in entries `Webhook` (path with `:params`,
  method, auth by header token or basic auth from a credential, request as start params, answer immediately / when
  the process ends or waits / by `RespondWebhook`, size and rate limit) and `RespondWebhook`; route
  `ANY /hook/<workflow>/<path>` without login.
- node UI: palette / picker groups in order with labels, trigger config forms (a rule list, cron with a
  readable preview of the next runs; webhook URL with copy button), "active triggers" on the workflow list.
- later (2027-01-01): a `filter` on Schedule, ErrorTrigger and Webhook (Condition rules on the start params, core
  `TriggerFilter`); a filtered webhook call answers 200 `{filtered: true}` without a process.

### E2 — lists and data (core; Counter across processes in the node)

Filter (rules like Condition on each element `item`; kept elements at the list or a target, removed ones optionally
at their own path — a list stays one token, so no second port), Sort (keys, direction, numbers / texts / dates), Limit (first /
last n), Unique (by fields), Fields (rename, remove, keep only), Json (parse text, to text), Text, DateTime (ISO
strings and Unix ms, timezone, German holidays as in the PHP original), Calculate (own safe parser: + - * / % ^,
brackets, min / max / round / abs, params as variables; error port), StopError (fails the token with a message),
Counter (per process; across processes via a node store hook). Each with config form hints, docs and port params.

### E3 — messages (Notify in the node, SendEmail as plugin)

SendEmail (SMTP credential type: host, port, TLS, user, password; to / cc / bcc, subject, text / HTML with
placeholders, attachments from file params later; error port), Notify (message to users / groups / roles in the bell
of flowtree-node, optional link to the process). Approval by mail stays with UserTask.

Done: Notify is built into flowtree-node (table `notification`, message bell next to the task bell, live event only
to the receiver). SendEmail is the plugin `flowtree-plugin-email` with its own small SMTP client (Node built-ins
only: tls / starttls without downgrade / none, AUTH PLAIN or LOGIN, UTF-8 MIME, text and / or HTML with escaped
values, bcc only in the envelope); credential type `smtp` `{host, port, security, user, password, from}`.

### E4 — database and code (plugins)

Sql (plugin, isolated by default: MariaDB / MySQL credential, parameterised queries only, rows as a list, affected
rows, timeout, max rows), Code (JavaScript in a worker thread per run: timeout, memory limit, no file system, network
or `require`; gets the params, returns params or a list; console output into the run trace).

Done: both are plugins of flowtree-node that ask to be isolated by default. Sql (`flowtree-plugin-sql`, mysql2):
placeholders always bound (lists for IN, placeholders in quotes refused), rows streamed up to maxRows, read only
transactions. Code (`flowtree-plugin-code`): a new Node.js process per run instead of a worker thread (the
permission model works per process): no file system, child processes, workers or code generation from strings,
empty environment, heap and time limit, and a vm context without any host object. Console output goes into the run
trace through `Step.next(port, params, message)` (core).

### E5 — from the PHP original (core)

Ideas of the PHP original that fit the core (see its entries `action_include`, `action_maxtry`, `connector_in / _out`):

- outcomes: `End` names how the process ended (`outcome`), `SubWorkflow` continues on a port per listed outcome
  (`outcomes`, the PHP original used the End names of the sub-workflow as ports);
- `MaxTry`: `max` passes on `action`, then `tryout` (three attempts, then someone is told);
- `Anchor` / `Jump`: continue at a named place without a drawn edge (keeps big workflows readable).

Done (2027-01-01): all in the core, see `runtime-api.md` §3. The `Counter` with `reset` already covers the PHP
original's "reset counter"; a "reset execute count" entry is not needed (`maxSteps` counts per run). Node UI: the
SubWorkflow form can fill `outcomes` from the child (`SubWorkflowHandler.outcomesOf`).

### E6 — more from the PHP original (core)

Entries `action_debug`, `action_globaldata` and `action_include` of the PHP original:

- `Debug`: a message (placeholders, optionally the params as JSON) to the runtime log (level severe … fine) and into
  the run trace of the step; the params pass unchanged;
- `GlobalData`: values in the global data of the process (`data.<key>`), shared by all tokens, branches and loop
  passes: `set` (param → key), `get` (key → param; a missing key removes the param), `delete`. The PHP original had
  only the frame of this entry;
- `Include`: no own entry. The PHP original ran the included workflow as a sub-process with the params of the
  parent and continued on the port named after the End it reached — that is `SubWorkflow` with `outcomes` (E5).

Done (2027-01-01).

## 5. Rules

- Every new entry: `configSchema` in vtseditor, `configHints`, `docs`, `params()` (what it adds), unit tests.
- Core entries stay dependency free and browser safe; anything that needs Node.js goes into flowtree-node or a plugin.
- Triggers never start a version that does not compile; a broken trigger config shows in the editor and the list.
- Secrets (webhook tokens, SMTP / SQL passwords) only through credentials.
