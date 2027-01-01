# FlowTree

Workflow engine for TypeScript/Node, a library for long-running business processes.

- **Workflow definition (format 2)**: entries + edges as JSON, validated with [vts](https://github.com/OpenSourcePKG/vts)
  schemas (the only runtime dependency).
- **Token runtime** (`WorkflowRuntime`): a process is plain data (`ProcessState`), parallel branches are tokens
  (split / join), stops are visible and resumable (error, wait, breakpoint, guard, missing port), limits per run and
  per process, retry / error port, sub-processes, definition versions with "adopt".
- **Basic entries** (browser safe, params and time only): triggers Start, Schedule, ErrorTrigger; flow Condition,
  Switch, Equal, Split, Join, Wait, SubWorkflow (with outcome ports), End, NoOp, StopError, Counter, MaxTry,
  Anchor / Jump, Debug; fields Set, FieldTo, Aggregate, Fields, Json, GlobalData; lists Filter, Sort, Limit, Unique; Text, DateTime,
  Calculate; people UserTask (see `docs/entries-roadmap.md`).
- **Format 1 layer** (`Entry`, `EntryGroup`, `Process`): the object model ported from PHP, convertible to format 2
  (`WorkflowConverter`).

## Install

```bash
npm install @stefanwerfling/flowtree
```

Node >= 22, ESM.

## Example (token runtime)

```ts
import {Ports, Step, WorkflowRuntime} from '@stefanwerfling/flowtree';

const runtime = new WorkflowRuntime();

runtime.handlers.register({
    type: 'Notify',
    version: 1,
    outputs: () => [{name: Ports.ACTION}],
    run: (_ctx, params) => Step.next(Ports.ACTION, {...params, notified: true})
});

runtime.loadDefinition({
    format: 2, id: 'order', version: 1, name: 'Order',
    entries: [
        {id: 'start', type: 'Start', typeVersion: 1, config: {}},
        {id: 'paid', type: 'Condition', typeVersion: 1, config: {field: 'status', op: 'eq', value: 'paid'}},
        {id: 'notify', type: 'Notify', typeVersion: 1, config: {}},
        {id: 'wait', type: 'Wait', typeVersion: 1, config: {event: 'paid'}},
        {id: 'end', type: 'End', typeVersion: 1, config: {}}
    ],
    edges: [
        {from: {entry: 'start', port: 'action'}, to: {entry: 'paid'}},
        {from: {entry: 'paid', port: 'true'}, to: {entry: 'notify'}},
        {from: {entry: 'paid', port: 'false'}, to: {entry: 'wait'}},
        {from: {entry: 'wait', port: 'action'}, to: {entry: 'paid'}},
        {from: {entry: 'notify', port: 'action'}, to: {entry: 'end'}}
    ]
});

const state = runtime.runSync(runtime.create('order', {params: {status: 'open'}}));
// state.status === 'waiting', the token waits on entry "wait" — store JSON.stringify(state) anywhere

runtime.resume(state, 'paid', {status: 'paid'});
runtime.runSync(state);                      // or: await runtime.run(state) for async handlers
console.log(state.status, state.result);     // ended {status: 'paid', notified: true}
```

## Example (engine: store, queue, worker threads)

```ts
import {MemoryExecutionQueue, MemoryProcessStore, PlacementRouter, ProcessEngine} from '@stefanwerfling/flowtree';
import {WorkerPool} from '@stefanwerfling/flowtree/node';

// steps of type "Ocr" run in worker threads (handlers from ./ocrHandlers.js: export const register = (registry) => ...)
const pool = new WorkerPool({module: new URL('./ocrHandlers.js', import.meta.url), size: 4});
const router = new PlacementRouter({self: 'main', nodes: () => [pool.info({Ocr: [1]})]});

const engine = new ProcessEngine({
    store: new MemoryProcessStore(),          // flowtree-node: MariaDB
    queue: new MemoryExecutionQueue(),        // flowtree-node: Redis Streams
    runtime: {router: router, capabilities: router, remote: pool}
});

await engine.deploy(definition);
await engine.listen({concurrency: 8});
const {id} = await engine.start('scan', {params: {file: 'a.pdf'}});

await engine.resume(id, 'approved', {by: 'anna'});   // events from the API / UI
setInterval(() => engine.tick(), 1000);              // timers, retries, join timeouts
```

The store, queue, router, remote executor and credential vault are interfaces (`src/Spi/`); the in-memory versions
are for tests and embedded use.

## Example (format 1 object model)

```ts
import {Action, End, EntryGroup, type EntryExecuteResult, type EntryParams, EntryTypeRegistry, Equal, Start,
    WorkflowManager} from '@stefanwerfling/flowtree';

class Notify extends Action {

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        const entry = this.getLinkObject();

        this._setEnd();

        return this._executeNext(entry, {...params, notified: true});
    }

}

// needed to import workflows that contain this type
EntryTypeRegistry.register('Notify', Notify);

const manager = WorkflowManager.getInstance();
const start = new Start();
const paid = new Equal(null, 'status', 'paid');
const notify = new Notify();
const end = new End();

start.addLink('', paid);
paid.addLink(Equal.LINK_TRUE, notify);
paid.addLink(Equal.LINK_FALSE, end);
notify.addLink('', end);

for (const entry of [start, paid, notify, end]) {
    entry.setGroupEntryId(start.getId());
    manager.getEntryList().addEntry(entry);
}

const process = manager.createProcess(start);

process.execute({status: 'paid'});           // or: await process.executeAsync(...) for async entries
console.log(end.getResult());                // {status: 'paid', notified: true}

const json = new EntryGroup(start.getId()).toJson();
const copy = new EntryGroup();

copy.fromJson(json);                         // same graph, new ids
```

Docs: [docs/architecture.md](docs/architecture.md) (target picture), [docs/runtime-api.md](docs/runtime-api.md)
(runtime API), [docs/porting.md](docs/porting.md) (format 1 layer, deviations from the PHP original).

## License

MIT
