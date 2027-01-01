# Runtime API (draft v3)

Status: **agreed draft** (decisions of 2026-12-29 in §10 and §12). Implemented: §1–§9 (steps 3a, 3b and 4, see the
"Implementation status" sections below — they win over the draft text where they differ). Target picture and reasoning:
[`architecture.md`](architecture.md). v3 replaces v2 (single position per process) by the token model, adds format v2,
ports, limits, remote execution, routing and credentials. Decisions Q1–Q7 of v2 are kept where they still apply
(section 10).

All new files live in `src/Schemas/` (generated), `src/Model/`, `src/Runtime/`, `src/Handlers/` (basic entries),
`src/Spi/`, `src/Protocol/`, `src/Engine/`, `src/Node/` (Node.js only), and start with `// New: ...`. The ported format 1 layer is unchanged.

## Implementation status (3b) — differences to the draft below

- **Types from schemas**: `ProcessState`, `Token`, `JoinState`, `TraceRecord`, … and the configs of the basic entries
  are vts schemas (vtseditor, `schemas/` → `src/Schemas/`), so stored states can be validated (`SchemaProcessState`).
  Enums: `ProcessStatus`, `TokenStatus` (`ready` | `stopped` — ended, joined and cancelled tokens are removed),
  `StopReason`.
- **Token** has `wait: {until, event, port, timeoutPort} | null` instead of `waitUntil`/`waitEvent`: `port` is the
  output taken when the wait ends (null = run the entry again, used by retry), `timeoutPort` when `until` passed while
  waiting for an event. `breakpointPassed` marks a passed `before` breakpoint. `ProcessState.wakeAt` (Unix ms) tells a
  scheduler when the process is due (ready / auto-resume tokens = now, waits, join timeouts).
- **Ports**: the default output port is `action` (format 1 link name), constants in `Ports`. Implicit ports: `error`
  (`settings.onError: 'port'`), `timeout` (`settings.deadline`: when it passed, the entry is skipped on `timeout`).
- **Step builders**: `Step.next(port = 'action', params?, message?)` (message: a note in the trace record of the step, e.g. console output), `Step.split(...emits)` (always opens a split scope, also
  for one output), `Step.wait({until?, event?, port?, timeoutPort?, params?})`, `Step.end(params?, terminate?)`,
  `Step.jump(entry, params?)`. One output with several edges = implicit split.
- **Handlers**: `start: true` marks trigger entries (compile error "no start entry" otherwise); `compile()` returns the
  config type; joins implement `join(view, config): JoinDecision` (`wait {deadline?}` | `emit {port, params, rest}`),
  the runtime keeps the join state and closes the scope. `RunContext` has `now()` (`credentials`, `persistent`: step 4).
- **Compiler** (`WorkflowCompiler.compile/assert`): definition validator + handler checks; findings with paths;
  `migrations` lists migrated configs. `CompiledWorkflow` is plain data; `WorkflowRuntime.load()` resolves the handlers.
  The hash is a pure-JS 106 bit hash (`WorkflowHash`, two cyrb53 rounds), not sha256, so the library runs in browsers.
- **Runtime** (`WorkflowRuntime`): `loadDefinition()` = compile + load; `create`, `run`, `runSync`, `resume`, `retry`,
  `moveTo`, `cancel`, `adoptCheck`, `adopt` as below (`complete()` for remote results: step 4).
  Guard stops `maxSteps`/`maxRunTime` and an aborted run (`signal`) resume on the next run; `maxTokens`, `deadline`,
  `failFast` stops do not. A state that runs on a changed definition with the same version is refused
  (`HASH_MISMATCH`).
- **Sub-processes / cross-workflow edges**: run in the same `run()` call; `RuntimeOptions.onSpawn(child, parent)` gets
  the child states. Without `persistentChildren` (set by the `ProcessEngine`, step 4) `SubWorkflow` throws if the
  child does not end. `RuntimeOptions.loadWorkflow(id, version)` loads a child workflow that is not loaded yet
  (async runs; the `ProcessEngine` loads it from its store, so sub-processes work after a restart).
- **Performance**: targets of §11 met (2026-12-30), `npm run build && npm run bench`.
- **Open**: `registerHandler` for the format 1 layer (Q2), join-without-split analysis (only a
  warning for joins with fewer than two incoming edges).

## Implementation status (4) — differences to §7–§9

- **SPI** (`src/Spi/`): `ProcessStore` (+ `Lease {renew, release}`, `StoreException` CONFLICT / NOT_FOUND),
  `ExecutionQueue` (job reasons `start | resume | retry | remote-result | wake | child`), `ExecutionRouter`,
  `RemoteExecutor`, `CredentialProvider` + `Secret`. In-memory defaults: `MemoryProcessStore` (JSON copies, revision
  check), `MemoryExecutionQueue` (priority, FIFO, delays, concurrency, `idle()`), `LocalRouter`, `PlacementRouter`,
  `MemoryCredentialProvider` (type + tenant check, audit callback).
- **Router**: `route(step, {process, tenant})` → `local | node {node} | none {reason}` — no `queue` target: a worker
  pool or a queue is a `RemoteExecutor` "node". `none` stops the token `node-missing`. `PlacementRouter` implements all
  placement modes on a `NodeDirectory {self, nodes()}` (handler type + version, credential ids, not draining) and is a
  `CapabilityIndex` too; an unlisted own node can run every step with a local handler.
- **RemoteExecutor**: `call(node, request): Promise<RemoteStepResult>` (awaited inside `run()`, like an async handler)
  and/or `execute(node, request)` (fire and forget: the token stops `remote`, the answer goes to
  `WorkflowRuntime.complete(state, result)`, the next run applies it; a failed send stops `error`); `cancel()` is
  called by `WorkflowRuntime.cancel()`. Remote errors take the same path as local ones (retry, error port, stop).
  Sub-workflows on other nodes (`RemoteSubprocessRequest`) have schemas only; flowtree-node implements them.
- **Runtime options**: `router`, `remote`, `capabilities` (compile entries without a local handler: ports from the
  edges, config not checked → warning), `credentials`, `remoteGlobal: 'none' (default) | 'all'` (global snapshot sent
  with remote steps, read-only there), `persistentChildren`. `Step.wait({rerun: true})` runs the entry again after the
  wait; the handler then sees that wait as `ctx.token.resumed` (not stored, e.g. `resumed.task`).
  `Step.wait({task})` stores a `TaskInfo` on `token.wait.task` (user tasks). Handlers with `ownerOnly: true` are never
  routed to another node.
- **Remote deadline**: a fire-and-forget step gets `token.remote.deadline` = now + `settings.timeout` + `remoteGraceMs`
  (default 10 s), else + `remoteTimeoutMs` (runtime option, default none). `wakeAt` includes it; at the deadline
  without result the request is cancelled on its node and the step fails with code `REMOTE_TIMEOUT` (retry / error
  port), a late result is ignored. `retry()` and `moveTo()` cancel a pending request (retry = resend).
- **Remote side**: `StepExecutor.execute(request, {signal})` (the signal aborts the step: `ctx.signal` fires, result
  `AbortError`), validates a `RemoteStepRequest`, runs the local handler with a
  reduced context (`remote: true`, read-only global, no `subprocess()`, entry timeout) and never throws (errors are in
  the result). `StepResultCodec` converts `StepResult` ↔ `StepResultData`.
- **Credentials**: `ctx.credentials.has(name) / get(name): Promise<Secret>`, resolved with the vault of the executing
  node (`CredentialScope {node, tenant, process, workflow, entry}`); requests only carry `CredentialRef`s.
- **Protocol** (`src/Protocol/`): schemas `Protocol/Step`, `Remote`, `Node`, `View` (the UI type is `ProcessSnapshot`,
  `ProcessView` is the handler view of a process); `Protocol.VERSION = 1`, `Protocol.assert(schema, data, what)`.
- **ProcessEngine** (`src/Engine/`, new): store + queue + runtime. `deploy`, `start`, `get`, `resume`, `retry`,
  `moveTo`, `cancel`, `adopt`, `complete`, `tick(now)` (enqueues due processes by `wakeAt`), `listen()`, `runJob()`.
  Every change runs under a lease (a leased job is enqueued again). Children are stored; a parent waits for a child
  with event `subprocess:<child id>` and is resumed with the outcome when the child ends, fails or is cancelled.
- **WorkerPool** (`flowtree/node`, `node:worker_threads`, not in the main entry point): a `RemoteExecutor.call` that
  runs steps in worker threads with the handlers of a module (`register(registry, data)`, optional `credentials()`); a
  crashed worker fails its pending steps and is replaced. `pool.info(handlers)` gives the `NodeInfo` for a
  `PlacementRouter`. Options `data` (to `register`) and `resourceLimits` (per worker). `call(node, request, {signal,
  credentials})`: the signal aborts the step in its worker; without a module `credentials()` the worker asks the
  caller's `CredentialAccess` back by slot name (values are revealed in the process only on demand).
- **DelegatedHandler** (main entry point): `DelegatedHandler.wrap(handler, executor, {node})` keeps the metadata of a
  handler (ports, config schema, compile, migrate, join) and sends `run()` through `executor.call()` with ctx.signal
  and ctx.credentials; delegated steps see `remote: true`, an empty global and no `subprocess()`.
- **EntryPluginWorkers** (`flowtree/node`): isolation of one entry plugin. Its own `WorkerPool` (default 1 worker,
  node `plugin:<name>`) loads the plugin again in each worker (`EntryPluginModule`: constructor(info), `onEnable()`,
  `registerEntries()`); `registerInto(own, registry)` registers the plugin's handlers delegated. A blocking, crashing
  or heap-exhausting step only hits its worker. Not a security sandbox (same process: fs, network, env).

## 1. Schemas (`schemas/` → `src/Schemas/`, implemented)

Schemas use **vts** (OpenSourcePKG, the schema library of figtree). They are designed in **vtseditor**: the source is
`schemas/schema.json` (+ `schemas/entries/*.json`), configured in `vtseditor.json`; the editor generates
`src/Schemas/**` (`Schema<Name>` + `type <Name>` + enums, index). Generated code is not edited by hand and not linted.
Start the editor with `npm run schemas` (port 5181, MCP endpoint `/mcp`). The `vtseditor.exports` key in
`package.json` lets other projects (flowtree-node) reference these schemas as extern.

```ts
const errors: SchemaErrors = [];
if (SchemaWorkflowDefinition.validate(data, errors)) { /* data: WorkflowDefinition */ }
```

What vts cannot express (integers, ranges, unique ids, references, "exactly one of") is checked by hand-written
validators in `src/Model/`, e.g. `WorkflowDefinitionValidator.validate(data)` →
`{ok: true, value} | {ok: false, errors: [{path, message}]}` (vts errors flattened to paths, then the semantic checks);
`assert()` throws `ModelException`. Entry configs are validated by the handler's vts schema (3b). JSON-Schema export
for UI forms: later, from the vts schema description (`describe()`) if needed.

## 2. Workflow definition — format v2 (`src/Model/`)

```ts
export interface WorkflowDefinition {
    format: 2;
    id: string;                                // stable workflow id
    version: number;                           // increased on every save (store), informational in the core
    name: string;
    description?: string;
    tenant?: string;                           // optional, enforced by flowtree-node (A4)
    settings?: WorkflowSettings;
    entries: EntryDefinition[];
    edges: EdgeDefinition[];
    meta?: Record<string, unknown>;            // free editor/app data
}

export interface WorkflowSettings {
    autoAdopt?: boolean;                       // default false: processes stay on their version until adopted (A2)
    limits?: Partial<Limits>;
    errorWorkflow?: string;                    // started with the failed process as input (optional)
    trace?: 'off' | 'steps' | 'params';        // run data per step (Q7), default off; RunOptions.trace wins
    retention?: {days?: number; failedDays?: number;}; // data for the host: days ended / aborted and failed
                                               // processes are kept (0 = forever); the engine itself deletes nothing
}

export interface EntryDefinition {
    id: string;                                // stable entry id (resume point, edges)
    type: string;                              // registered type name (aliases allowed)
    typeVersion: number;                       // handler version the config was written for
    name?: string;                             // label (format 1: description)
    config: Record<string, unknown>;           // validated against the handler's config schema
    credentials?: Record<string, CredentialRef>;
    settings?: EntrySettings;
    ui?: {x: number; y: number; color?: string; border?: string; icon?: string};   // format 1 editor data
    meta?: Record<string, unknown>;            // e.g. format 1 process_name / process_percent / ...
}

export interface EntrySettings {
    timeout?: number;                          // ms, per execution
    retry?: {max: number; delay: number; backoff?: number};   // delay ms, no upper cap
    onError?: 'stop' | 'port';                 // 'port' = continue on the 'error' port (needs an edge)
    breakpoint?: 'before' | 'after' | null;
    placement?: PlacementHint;                 // admin/router hint, see 7.
}

export interface EdgeDefinition {
    from: {entry: string; port: string};       // output port (lower-cased compare, as format 1 link names)
    to: {entry: string; port?: string};        // input port, default 'in'
    target?: {workflow: string; entry?: string};   // cross-workflow edge (format 1 Connector), instead of `to`
}

export interface CredentialRef {
    id: string;                                // id in the owner node's vault
    type: string;                              // credential type, e.g. 'smtp', 'oauth2'
}
```

- **Import of format 1** (`EntryGroupData`, also exports of the PHP original): `WorkflowConverter.fromV1(data)` —
  links become edges (`link name` → output port); a link to an entry of the group is `to`, a link outside the group
  (Connector to another workflow) is `target`; entry params become `config`, format 1 editor data (`position_x/y`,
  `color_*`, `icon`) goes to `ui`, `process_*` params and format 1 attributes (`version`, `start_type`, …) to `meta`,
  the condition timeout to `settings.deadline`, the description to `name`. `toV1()` is the inverse
  (round-trip tests in `tests/unit/Model.test.ts`). Format 1 itself is validated by `SchemaWorkflowV1`.
- **Serialization**: JSON only (A3: no XML anywhere).
- **Validation**: `WorkflowDefinitionValidator` (vts structure + graph checks) + `WorkflowCompiler` (handler configs, ports, section 4).

## 3. Entry handlers (`src/Runtime/`)

```ts
export type Params = Readonly<Record<string, unknown>>;

export interface PortDefinition {
    name: string;
    label?: string;
    description?: string;
}

export interface EntryHandler<C = Record<string, unknown>> {

    readonly type: string;                     // registered name
    readonly version: number;                  // handler version (EntryDefinition.typeVersion)
    readonly category?: string;                // UI grouping
    readonly configSchema?: SchemaType<C>;     // UI form + validation
    readonly credentials?: readonly {name: string; type: string; required?: boolean}[];

    /** Input ports (default ['in']). Join/merge entries have several. */
    inputs?(config: C): readonly PortDefinition[];

    /** Output ports — may depend on the config (a Switch gets one port per configured case). */
    outputs(config: C): readonly PortDefinition[];

    /** UI hints of config fields: readable label and / or widget (path pickers, durations, tables; U2-U4). */
    readonly configHints?: readonly ConfigFieldHint[];

    /** Documentation for the editor (markdown subset, English; U4). */
    readonly docs?: string;

    /** May emit several tokens (Step.split): a join after it needs only one incoming edge (no compiler warning; U7). */
    readonly split?: boolean;

    /** Design-time params leaving on `port`, given the params arriving (U1, default unchanged). */
    params?(config: C, input: readonly ParamSpec[], port: string): readonly ParamSpec[];

    /** Migrate a config written for an older handler version (optional). */
    migrate?(config: unknown, fromVersion: number): C;

    /** Precompute per compiled entry (structured-cloneable result). Default: the config. */
    compile?(config: C, entry: EntryInfo, scope: CompileScope): unknown;   // scope.anchor(name) -> entry id (E5)

    /** Named jump target (Anchor) and the Anchor an entry jumps to (Jump); names unique per workflow (E5). */
    anchor?(config: C): string | null;
    jumpTo?(config: C): string | null;

    /** Execute one step. Sync handlers return directly (no Promise allocated). */
    run(ctx: RunContext, params: Params, config: C): StepResult | Promise<StepResult>;

    /** Executed when a join receives a token (join handlers only, see 5.3). */
    join?(state: JoinState, arrived: TokenView): JoinDecision;
}
```

`EntryTypeRegistry.registerHandler(handler)` registers a handler (and creates a `HandlerEntry` class for the ported
layer, Q2). Versioning: several versions of a type can be registered; the compiler picks `typeVersion` or migrates.

Design-time params (U1, `docs/ui-roadmap.md`): `WorkflowParams.analyze(definition, registry, {start?})` runs a data
flow over the graph without executing anything: every entry maps the `ParamSpec[]` arriving to the list leaving per
port (`params()`, default unchanged; new or changed params get the entry as `source`), incoming edges are merged with
`ParamSpecs.union` (missing on one edge → `partial`, type conflict → `unknown`), loops iterate to a fix point. Unknown
types, broken configs and throwing handlers pass the params on, so drafts work. Implemented by Start (form values),
Set, FieldTo, Split (`as`, `<as>Index`), Join (merge array key), Aggregate, SubWorkflow (`as`), UserTask
(`resultKey`: outcome, values per form field, by, at). `ParamSpecs` holds the list helpers (set / remove / rename /
copy with children, `fromValue`, `fromForm`).

### Step results

```ts
export type StepResult =
    | {kind: 'emit'; outputs: readonly Emit[]}                       // 1 output = move on, n outputs = parallel split
    | {kind: 'wait'; params?: Params; until?: number; event?: string} // stop 'wait' (time and/or external event)
    | {kind: 'end'; params?: Params; terminate?: boolean}            // end the token (terminate: the process)
    | {kind: 'jump'; entry: string; params?: Params};                // format 1 EntryExceptionNext

export interface Emit {
    port: string;
    params?: Params;                                                 // omitted = unchanged
}

export class Step {                                                  // static builders
    public static next(port?: string, params?: Params, message?: string): StepResult;   // message: note for the trace
    public static split(...outputs: Emit[]): StepResult;
    public static wait(wait?: WaitOptions): StepResult;
    public static end(params?: Params, terminate?: boolean): StepResult;
    public static jump(entry: string, params?: Params): StepResult;
}
```

Errors are thrown (any `Error`); the engine applies `settings.retry` / `onError` (section 6).

### Run context

```ts
export interface RunContext {
    readonly process: Readonly<ProcessInfo>;   // id, workflow, meta, tenant (no tokens)
    readonly token: TokenView;                 // id, scope, attempt
    readonly entry: EntryInfo;                 // id, type, typeVersion, name
    readonly signal: AbortSignal;              // abort / entry timeout / run time limit
    readonly deadline: number | null;          // ms epoch, earliest of the limits
    readonly global: GlobalData;               // process global data (get/set/has/delete) — local runs only
    readonly credentials: CredentialAccess;    // get(name): Promise<Secret>, resolved on the executing node
    readonly logger: Logger;                   // Core Logger
    readonly remote: boolean;                  // executed on another node than the process owner

    subprocess(workflow: string, params?: Params, options?: SubprocessOptions): Promise<ProcessState>;
}
```

Remote steps get a reduced context: `global` is read-only snapshot data sent with the request (only keys the handler
declares, or none), `subprocess()` starts the child on the executing node.

### Basic entries (`src/Handlers/`)

`Start`, `End`, `Condition` (one comparison `field`/`op`/`value` or `valueFrom`, or `rules` combined with
`match` all/any, one level of groups; ports `true`/`false`), `Switch` (ports from config cases + `default`), `FieldTo`, `Set`
(params mapping, A5), `Split` (array/batchSize → tokens), `Join` (`all`/`any`/`count`, timeout), `Aggregate`,
`Wait` (time/event), `SubWorkflow`, `UserTask` (human task, see `docs/human-tasks.md`), `NoOp`. The ported
`Equal`/`FieldTo` keep their format 1 semantics. Helpers: `TextTemplate` (`{{params.a.b}}`, paths only) and
`FormValidator` (`check(spec)`, `validate(spec, values)`).

Lists and data (E2 of `docs/entries-roadmap.md`), all on params alone: `Filter` (rules of Condition on each element
`item` / `itemIndex`, kept elements at the list or `target`, removed ones at `removed`), `Sort` (keys with path,
direction, kind auto / number / text / date; missing values last, stable), `Limit` (first / last n), `Unique` (by paths or
the whole element), `Fields` (rename, remove, keep only), `Json` (parse / stringify; port `error`), `Text` (between,
replace, case, trim, match, extract, split, join, length; placeholders in its texts), `DateTime` (now, add / subtract,
format, parts, between, round, info with German holidays; wall clock of a time zone, default UTC; port `error`),
`Calculate` (`Formula`: safe parser, + - * / % ^, min max round floor ceil abs sqrt, params by path; port `error`),
`StopError` (fails the token with a message), `Counter` (per process in the global data `counter.<name>`).

From the PHP original (E5): `End` with an `outcome` (kept as `ProcessState.outcome`, the last End reached wins;
`Step.end(params, terminate, outcome)`), `SubWorkflow` with `outcomes` (one port per listed child outcome, other
ends on `action`; `SubWorkflowHandler.outcomesOf(definition)` lists the End outcomes for a config form), `MaxTry`
(`max` passes on `action`, then one on `tryout`; count per process in `maxtry.<name>`, starts again unless `keep`),
`Anchor` / `Jump` (named jump without an edge: the compiler collects `anchor()` names into the `CompileScope`, Jump
resolves its Anchor in `compile()` — unknown or duplicate names are compile errors; `WorkflowParams` follows
`jumpTo()` like an edge on the pseudo port `jump`).

E6: `Debug` (message with placeholders to `RunContext.logger` and as the trace message of the step, `params: true`
appends the params as JSON), `GlobalData` (`set` / `get` / `delete` of `data.<key>` in the global data of the process;
`get` declares its target params for `WorkflowParams`). The PHP original's `Include` is `SubWorkflow` with `outcomes`.
Error ports pass `error: {name, message}` like `onError: port`. Helpers: `ListParam`, `DateValue`, `Holidays`, `Formula`.

Triggers (E1 of `docs/entries-roadmap.md`): `Schedule` (rules every N seconds / minutes / hours / days / months,
weekdays, or cron, in a time zone; params of the config + `schedule.at`) and `ErrorTrigger` (a failed process of another
workflow of the same tenant; params `failed.*`). Both are fired by `ProcessTriggers` (`ProcessEngine.triggers`):
`deploy()` registers the trigger entries of the latest version, the host calls `triggers.tick(now)` regularly for the
schedules (missed runs are dropped), a run that fails a process starts the ErrorTriggers. Host-specific triggers such as
the Webhook of flowtree-node live in the host. Helpers in `src/Trigger/`: `ZonedTime` (wall clock of an IANA zone via
Intl), `CronExpression` (`[second] minute hour day month weekday`, next time in a zone, daylight saving gaps skipped),
`ScheduleRules` (rules -> cron, `check`, `next`, `upcoming`). Groups of entry types: `EntryCategories` (display order of `EntryHandler.category`).

Trigger filter: `Schedule` and `ErrorTrigger` (and the Webhook of the host) take an optional `filter`, a
`ConditionConfig` evaluated on the params the process would start with; `TriggerFilter.matches(filter, params)` is
false → nothing starts (a filtered schedule run is not repeated). `TriggerFilter.issues()` / `ConditionHandler.issues()`
check it at compile time, `ConditionHandler.matches(params, config)` is the evaluation of Condition.

## 4. Compiled workflow

```ts
export interface CompiledWorkflow {
    readonly format: 2;
    readonly id: string;
    readonly version: number;
    readonly hash: string;                     // sha256 of the canonical definition (without ui/meta)
    readonly starts: readonly number[];        // entry indices of Start entries (several triggers allowed)
    readonly entries: readonly CompiledEntry[];
    readonly limits: Limits;
}

export interface CompiledEntry {
    readonly id: string;
    readonly type: string;
    readonly typeVersion: number;
    readonly local: boolean;                   // handler registered on this node; false = remote-capable only
    readonly config: unknown;                  // handler.compile() result
    readonly credentials: Readonly<Record<string, CredentialRef>>;
    readonly settings: Readonly<EntrySettings>;
    /** output port (lower-cased) -> targets (an output may fan out to several entries = implicit split) */
    readonly out: Readonly<Record<string, readonly CompiledTarget[]>>;
    readonly inputs: readonly string[];
}

export type CompiledTarget =
    | {entry: number; port: string}            // index in this workflow
    | {workflow: string; entry: string | null};// cross-workflow (resolved at run time)
```

Compile-time checks (all findings at once, `CompileError[]`): unknown type (unless a `CapabilityIndex` says a remote
node has it), config invalid for the schema, edge from an unknown port, dangling edge, missing Start, required
credential missing, join without matching split (warning).

## 5. Process state — tokens

```ts
export type ProcessStatus = 'new' | 'running' | 'waiting' | 'ended' | 'failed' | 'aborted';
export type TokenStatus = 'ready' | 'running' | 'stopped' | 'joined' | 'ended' | 'cancelled';

export interface ProcessState {
    readonly format: 2;
    id: string;
    revision: number;                          // optimistic concurrency in the store
    workflow: string;
    version: number;                           // definition version it last ran with
    hash: string;                              // hash of the version the process runs on
    autoAdopt: boolean;                        // copied from the workflow settings at creation
    status: ProcessStatus;                     // derived from the tokens, stored for queries
    parentId: string | null;
    rootId: string | null;
    owner: string | null;                      // node id that owns the process (federation)
    tenant: string | null;
    triggerSource: string | null;
    meta: Record<string, unknown>;             // name, percent, responsible, category ... (free)
    global: Record<string, unknown>;
    tokens: Token[];                           // active and stopped tokens (ended ones only in the trace)
    joins: Record<string, JoinState>;          // key: `${entryId}|${scopeKey}`
    stats: ProcessStats;
    result: Params | null;
    outcome?: string;                          // EndConfig.outcome of the End reached (E5)
    trace?: TraceRecord[];                     // optional (Q7)
}

export interface Token {
    id: string;
    entry: string;                             // entry id (never an index — definitions may change)
    port: string;                              // input port it arrived on
    params: Params;
    status: TokenStatus;
    scope: ScopeFrame[];                       // split lineage, innermost last
    attempt: number;                           // retries of the current entry
    stop: TokenStop | null;
    waitUntil: number | null;                  // Unix ms; scheduler skips before
    waitEvent: string | null;                  // resume(processId, event, data)
    remote: {node: string; request: string} | null;
}

export interface ScopeFrame {
    split: string;                             // id of the split token / entry execution
    index: number;
    count: number | null;                      // null = unknown (streaming split)
}

export type StopReason = 'error' | 'breakpoint' | 'wait' | 'remote' | 'guard' | 'missing-port' | 'node-missing' | 'aborted';

export interface TokenStop {
    reason: StopReason;
    at: number;                                // Unix ms
    message?: string;
    error?: {name: string; message: string; stack?: string; code?: string | number};
}

export interface ProcessStats {
    steps: number;                             // current/last run
    stepsTotal: number;
    runTime: number;                           // ms of the current/last run
    workTime: number;                          // ms summed over runs
    began: number | null;
    ended: number | null;
}
```

Status derivation: `running` while a run is active; `ended` when no token is left (or a terminate end);
`failed` when at least one token stopped with `error`/`node-missing` and none is ready; otherwise `waiting`.
Mapping to format 1: `entry_current_id` = the entry of the (single) token, `entry_end_id` = the End reached,
`entry_execute_count` = `stats.steps`, `params.global` = `global`.

### 5.3 Joins

A `Join` entry with mode `all` collects tokens with the same innermost `ScopeFrame.split` until `count` arrived,
then emits one token (scope popped) with the params merged by the join config (`merge: 'array' | 'object' | 'first'`).
`any` emits the first; the siblings are cancelled or continue depending on the join option `rest` (default `cancel`, A1). `count(n)` emits after n. `timeout` emits what arrived (port
`timeout`). The join state is part of `ProcessState.joins`, so a join can wait across runs and restarts.

## 6. Runtime

```ts
export interface Limits {
    maxSteps: number;                          // per run, default 250
    maxRunTime: number;                        // ms per run, default 60_000
    maxTokens: number;                         // per process, default 10_000
    deadline: number | null;                   // Unix ms per process
}

export interface RuntimeOptions {
    handlers?: EntryHandlerRegistry;
    limits?: Partial<Limits>;
    router?: ExecutionRouter;                  // default: everything local
    remote?: RemoteExecutor;                   // required if the router returns a node
    credentials?: CredentialProvider;          // default: none (handlers needing credentials fail)
    store?: ProcessStore;                      // older definition versions, sub-processes, resume by id
    now?: () => number;                        // Unix ms, injectable for tests
    nodeId?: string;                           // owner id written into new processes
    traceLimit?: number;                       // max. trace records per process, oldest dropped (default 1000)
}

export interface RunOptions {
    signal?: AbortSignal;
    merge?: 'given-wins' | 'stored-wins';      // Q1, for params given to run()
    throwOnError?: boolean;                    // Q4
    trace?: boolean | 'params';                // Q7: off / steps / steps with params; default settings.trace
    limits?: Partial<Limits>;
}

export interface AdoptReport {
    ok: boolean;                               // adopt() applied / adoptCheck(): would apply without further mapping
    from: number;                              // version before
    to: number;                                // target version
    tokens: {token: string; entry: string; target: string | null; reason?: 'missing' | 'port-changed' | 'join-changed'}[];
    migrations: {entry: string; fromVersion: number; toVersion: number}[];   // handler config migrations
}

export class WorkflowRuntime {
    public constructor(options?: RuntimeOptions);

    public load(workflow: CompiledWorkflow): void;           // several versions per id may be loaded
    public unload(id: string, version?: number): void;

    public create(workflowId: string, options?: CreateOptions): ProcessState;

    /** Run all ready tokens until each stopped/ended or a limit hit. Never throws for entry errors (Q4). */
    public run(state: ProcessState, params?: Params, options?: RunOptions): Promise<ProcessState>;
    public runSync(state: ProcessState, params?: Params, options?: RunOptions): ProcessState;   // throws ASYNC_HANDLER

    /** External event / data for tokens waiting on `event` (or a token id). Makes them ready; call run() after. */
    public resume(state: ProcessState, event: string, data?: Params, tokenId?: string): number;

    /** Result of a remote step (called by the RemoteExecutor / protocol handler). */
    public complete(state: ProcessState, tokenId: string, request: string, result: StepResult | {error: SerializedError}): void;

    /** Definition change ("Übernehmen", A2): what would adopting the new version do? No change to the state. */
    public adoptCheck(state: ProcessState, target: CompiledWorkflow): AdoptReport;

    /** Move the process to the new version; tokens by entry id, the others via mapping (old entry id -> new entry id). */
    public adopt(state: ProcessState, target: CompiledWorkflow, mapping?: Record<string, string>): AdoptReport;

    /** Repair: move a stopped token to another entry (UI), clear breakpoints, retry now. */
    public moveTo(state: ProcessState, tokenId: string, entryId: string): void;
    public retry(state: ProcessState, tokenId?: string): void;
    public cancel(state: ProcessState, tokenId?: string): void;
}
```

### The loop (per run)

```
ready = tokens with status ready (waitUntil passed) — FIFO, depth-first per token (cheap, predictable)
while ready not empty:
    guard: steps >= maxSteps or runTime >= maxRunTime → stop 'guard' for all ready tokens; break
    t = ready.shift(); e = entry(t.entry)                  // id → index once per token per run
        unknown id → stop 'node-missing'
    breakpoint 'before' (not yet passed for this attempt) → stop 'breakpoint'
    route = router.route(step)                             // local | queue | node
        node  → remote.execute(request); t.remote = {...}; stop 'remote'; continue
        queue → hand over (flowtree-node); continue
    r = handler.run(ctx, t.params, e.config)               // await only if thenable; entry timeout via signal
        throw → attempt < retry.max → t.waitUntil = now + delay·backoff^attempt; stop 'wait' (retry)
                onError 'port' and edge exists → treat as Step.next('error', {...params, error})
                else → stop 'error'
    apply r:
        emit  1 output  → t moves (all targets of the port; >1 target = implicit split)
              n outputs → split: new tokens with pushed ScopeFrame {split, index, count: n}
              no edge for port → stop 'missing-port' (Q3)
              target is a Join → join state; maybe emit
        wait  → stop 'wait' (waitUntil / waitEvent)
        end   → token ended; terminate → cancel all; result = params
        jump  → t.entry = target
    breakpoint 'after' → stop 'breakpoint' on the new position
    steps++, maxTokens check
state.status = derive(tokens)
```

The state object is owned by the runtime during a run and returned mutated (no deep copy). A store/lease prevents
concurrent runs of the same process (`ALREADY_RUNNING`).

## 7. SPI — interfaces with in-memory defaults (`src/Spi/`)

```ts
export interface ProcessStore {
    save(state: ProcessState): Promise<void>;              // checks revision, increments it
    load(id: string): Promise<ProcessState | null>;
    delete(id: string): Promise<void>;                     // with all processes of rootId
    find(filter: ProcessFilter): AsyncIterable<ProcessState>;
    count(filter: ProcessFilter): Promise<number>;
    lease(id: string, ttlMs: number): Promise<Lease | null>;
    saveDefinition(def: WorkflowDefinition): Promise<void>;           // versions kept while a process references them
    loadDefinition(id: string, version?: number): Promise<WorkflowDefinition | null>;
}

export interface ProcessFilter {
    workflow?: string; status?: ProcessStatus | ProcessStatus[]; entry?: string; reason?: StopReason;
    parentId?: string; rootId?: string; triggerSource?: string; tenant?: string; dueBefore?: number;
}

export interface ExecutionQueue {
    enqueue(job: ExecutionJob, options?: {delayMs?: number; priority?: number}): Promise<void>;
    consume(handler: (job: ExecutionJob) => Promise<void>, options?: {concurrency?: number}): Promise<Consumer>;
}

export interface ExecutionJob { processId: string; tokenIds?: string[]; reason: 'start' | 'resume' | 'retry' | 'remote-result' }

export interface ExecutionRouter {
    route(step: StepInfo): RouteDecision;                   // sync, called per step — must be cheap
}

export type RouteDecision = {target: 'local'} | {target: 'queue'; queue?: string} | {target: 'node'; node: string};

export interface StepInfo {
    workflow: string; entry: string; type: string; typeVersion: number;
    credentials: readonly CredentialRef[]; placement?: PlacementHint; tenant: string | null; tags: readonly string[];
}

export type PlacementHint = {mode: 'local-only' | 'prefer-local' | 'least-loaded' | 'any'} | {mode: 'pinned'; node: string} | {mode: 'label'; labels: Record<string, string>};

export interface RemoteExecutor {
    execute(request: RemoteStepRequest): Promise<void>;     // answer arrives via runtime.complete()
    startSubprocess(request: RemoteSubprocessRequest): Promise<void>;
    cancel(node: string, request: string): Promise<void>;
}

export interface CredentialProvider {
    has(ref: CredentialRef): boolean;
    resolve(ref: CredentialRef, scope: CredentialScope): Promise<Secret>;   // scope: process/entry/tenant for audit + rules
}

export class Secret {                                        // value never serialized
    public constructor(value: unknown);
    public reveal<T = unknown>(): T;
    public toJSON(): string;                                 // '[redacted]'
    public toString(): string;                               // '[redacted]'
}
```

In-memory defaults in flowtree: `MemoryProcessStore`, `MemoryExecutionQueue`, `LocalRouter`, `MemoryCredentialProvider`.
flowtree-node: MariaDB store, Redis Streams queue (figtree `ClusterQueue`), rule-based router fed by the federation
registry, HTTP/WS remote executor, encrypted vault. `WorkerPool` (`node:worker_threads`) is a router target `queue`
inside one process.

## 8. Protocol (`src/Protocol/`) — types + schemas, no transport

- `NodeHello` / `NodeHeartbeat`: node id, version, entry types + versions, credential ids (no values), load, limits, labels.
- `RemoteStepRequest`: request id, owner node, process id, token id, entry (type, typeVersion, compiled config,
  credential refs), params, global snapshot (declared keys), deadline, trace flag.
- `RemoteStepResult`: request id, `StepResult` or serialized error, stats (duration), executing node.
- `RemoteSubprocessRequest` / `...Result`, `Cancel`.
- UI/API: `ProcessView` (state + definition version + redacted trace), `WorkflowListItem`, `CompileErrors`.

All messages are versioned (`protocol: 1`) and validated with their vts schemas on receipt.

## 9. Credentials (summary, see architecture §6)

- Definitions carry `CredentialRef`s; values only exist inside `ctx.credentials.get()` on the executing node, wrapped in
  `Secret`.
- The router prefers nodes where `CredentialProvider.has(ref)` is true (credential affinity); a step whose credentials
  exist nowhere fails at compile time (or with stop `error` if the vault changed later).
- Trace/params never contain `Secret` values (`toJSON()` redacts); handlers must not copy revealed values into params
  (lint rule/docs; a debug check can scan emitted params for revealed values in tests).

## 10. Decisions carried over from v2

- **Q1** given params win (`merge: 'stored-wins'` for format 1 behaviour).
- **Q2** one registration (`registerHandler`) for both engines.
- **Q3** missing port target → visible stop `missing-port`, not failed.
- **Q4** entry errors stop the token (`error`), `run()` resolves; `throwOnError` rethrows.
- **Q5** sub-processes are own `ProcessState`s; `ctx.subprocess()` returns the child state, the parent decides.
- **Q6** replaced by A2: a process stays on its definition version until `adopt()` (resume by entry id + mapping);
  `autoAdopt` workflows resume by entry id in the latest version (`node-missing` + `moveTo()` for repairs).
- **Q7** stops are always recorded; a trace is off by default. It is switched on per workflow (`settings.trace`) or per
  run (`RunOptions.trace`, wins). Each `TraceRecord` has entry, kind, emitted ports, duration and message; with
  `params` also the input params of the step (`params`) and the params it passed on (`output`: for a move, a fan-out
  with the same params, wait, jump and end — not for a split into several tokens). Params are JSON copies, so
  secrets appear as `"[redacted]"`. The newest `traceLimit` records (default 1000) are kept per process.

## 11. Performance targets

| | today (`Process`) | target `runSync` | target `run` (sync handlers) |
|---|---|---|---|
| per step, single token chain | ~1 µs | ≤ 0.3 µs | ≤ 0.4 µs |
| split 1 → 1,000 tokens + join | — | ≤ 1 ms | ≤ 1.5 ms |
| **measured 2026-12-30** (chain / split + join) | | 0.29 µs / 0.79 ms | 0.34 µs / 0.74 ms |

Before: split + join 6–8 ms with `maxSteps` raised (the default 250 cuts it into slices). What it took:
- join states are found through a per-run `Map` (split id → entry id) instead of `state.joins["<entry>|<split>"]`
  with a freshly built key per arrival (V8 hashed and internalized it every time)
- token ids: one random UUID prefix per runtime + counter (`<uuid>.<base36>`, ≤ 50 chars) instead of `randomUUID()`
  per token; with `idGenerator` set every id comes from it
- the clock is read every `WorkflowRuntime.CLOCK_EVERY` (16) steps, after every `await` and on every step while
  tracing: `maxRunTime` / `deadline` guards may act up to 15 steps late
- shared never-aborting `ctx.signal` and a shared `ctx.credentials` for entries without credentials; split scopes
  without `concat` / spread; `Split` and `Set` avoid computed keys and re-parsing their config per step

Router calls are on the hot path: `LocalRouter` must be a constant; rule routers precompute per compiled entry.
Benchmark: `tests/bench/runtime.bench.mjs` against `dist/` (`npm run build && npm run bench`), not part of `npm test`.

Validation uses the vts `SchemaCompiler` (vts 7253349): the top-level documents and messages (`WorkflowDefinition`,
`WorkflowV1`, `ProcessState`, `StepResultData`, `Remote*`, `NodeHello`, `NodeHeartbeat`, `ProcessSnapshot`,
`WorkflowListItem`, `CompileErrors`) are marked "Compiled" in vtseditor (generated as
`SchemaCompiler.prepare(..., {arrays: 'index'})`, safe for JSON data), and `Protocol.assert()`, the definition
validator, the format 1 converter and the handler config check call `SchemaCompiler.validate()`. Same results and
errors as `validate()`; valid data is 2–6× faster (definition with 200 entries: 564 µs → 161 µs). Compiling freezes a
schema: handler `configSchema`s must not change after registration.

## 12. Decisions on the runtime

Decided (2026-12-29), see also `architecture.md` §10 (A1–A5):

- **R1** ready tokens run one after another, depth-first per token.
- **R2** a failed step stops only its token (default); `failFast` (stop the whole process) as an option.
- **R3** `global` writes from parallel branches: last write wins.
