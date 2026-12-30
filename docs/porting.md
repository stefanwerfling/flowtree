# Porting notes: Workflow

Port of the PHP original `Workflow/` (~4,400 lines; the format 1 layer). The foundation (Exception, Logger, EList, Time, Utils, Cronjob,
EntryInformation, JSON interfaces) is part of flowtree in `src/Core/` (no logictree dependency), reduced to what the
workflow port uses. **XML import/export was dropped** (2026-12-29, JSON only) — see "Left out". There is no `Factory` — `WorkflowManager.getInstance()`
is the access point.

## File map

| PHP original | FlowTree (TS) |
|---|---|
| `Workflow/WorkflowManager.php` | `src/WorkflowManager.ts` |
| `Workflow/WorkflowCronjob.php` | `src/WorkflowCronjob.ts` (+ `execAsync()`) |
| `Workflow/WorkflowSimpleXml.php` | `src/WorkflowImportIds.ts` (only the id remapping table) |
| `Workflow/Entry/IEntry.php` | `src/Entry/IEntry.ts` (+ `EntryParams`, `EntryExecuteResult`) |
| `Workflow/Entry/Entry.php` | `src/Entry/Entry.ts` |
| `Workflow/Entry/EntryGroup.php`, `EntryPath.php`, `EntryList.php` | `src/Entry/EntryGroup.ts`, `EntryPath.ts`, `EntryList.ts` |
| `Workflow/Entry/EntryLink.php`, `EntryLinkList.php` | `src/Entry/EntryLink.ts`, `EntryLinkList.ts` |
| `Workflow/Entry/EntryParam.php`, `EntryParamList.php` | `src/Entry/EntryParam.ts`, `EntryParamList.ts` |
| `Workflow/Entry/EntryException.php`, `EntryExceptionNext.php`, `EntryExceptionExecuteMax.php` | `src/Entry/EntryException.ts`, `EntryExceptionNext.ts`, `EntryExceptionExecuteMax.ts` |
| `Entry::cast()` / `EntryList::createEntry()` (`class_exists` + `new $class`) | `src/Entry/EntryTypeRegistry.ts` (new) |
| `Workflow/Entry/Types/{Start,End,Action,Condition,Connector}.php` | `src/Entry/Types/*.ts` |
| `Workflow/Entries/{Equal,FieldTo}.php` | `src/Entries/*.ts` |
| `Workflow/Process/{Process,Subprocess,ProcessGlobalData,ProcessParam,ProcessParamList,ProcessInfo,ProcessList}.php` | `src/Process/*.ts` |
| `WorkflowManager::$_activProcess` during execute | `src/Process/ProcessContext.ts` (new, `AsyncLocalStorage`) |

## Execution model

- **Graph**: entries (`Start`, `Action`s, `Condition`s, `Connector`, `End`) hold named `EntryLink`s to other entries by id.
  Links are resolved through the entry list of the `WorkflowManager` singleton, so every entry that should be
  reachable must be in `WorkflowManager.getInstance().getEntryList()`.
- **Group** (`EntryGroup`): one workflow = its `Start` plus all entries whose `groupEntryId` is the start id.
  It is the unit of export/import (XML root element / `EntryGroupData`), offers lookups and `checkStructur()`
  (every path from a start reaches an `End`, a `Connector` or a cycle). `EntryPath` searches predecessors /
  successors by type name (`SEARCH_CLASS`) or entry type (`SEARCH_TYPE`), with a max depth.
- **Run**: `Process.execute(params)` overlays the stored process params on `params`, resets the global data and
  executes the current entry (resume point) or the start. Each entry runs
  `_setStart(params)` → work → `getLinkObject(name)` → `_setEnd()` → `next.execute(params)` (recursion; built-ins use
  `_executeNext()`). An `Action` has one link (`action`), a `Condition` picks a link by name (`Equal`: `true`/`false`),
  `Connector` jumps to a start, `End` ends the process and keeps its params as `getResult()`.
  An entry may throw `EntryExceptionNext` to continue elsewhere (the process loop catches it).
- **Waiting**: an entry that returns without continuing leaves the process open; `_setStart()` made it the
  current entry, so the next `execute()` (e.g. by `WorkflowCronjob`) resumes there. `_setEnd(params)` stores
  params + global data in the process param list, which the next run merges in again.
- **Global data** (`ProcessGlobalData`): per run (reset at `execute()`), restored from `params.global` by the first
  entry. Holds `entry_execute_count`, `time_work`, `time_work_begin/_end` and user values
  (`WorkflowManager.getGlobalData()/setGlobalData()` inside a run).
- **Max-execution guard**: `_setStart()` returns false once `entry_execute_count >= entry_execute_max`
  (default `VALUE_ENTRY_EXECUTE_MAX` = 250); the entry stops, the process stays open (guard per run).
- **Timeout**: a `Condition` with `setTimeout(time)` past due takes its `timeout` link.
- **Sub-process**: an entry calls `manager.createSubProcess(start, manager.getActivProcess()!)` and executes it;
  the parent stays the active process afterwards.

### Async entries

`execute()` returns `EntryExecuteResult = void | Promise<void>`. Sync entries return nothing (the PHP model, unchanged).
An async entry returns a Promise and awaits its successor (`await this._executeNext(entry, params)`).
`Process.executeAsync()` awaits the chain (sync entries behave exactly as in `execute()`);
`Process.execute()` throws `EntryException` (`ASYNC_ENTRY`) when an entry returns a Promise. The active process is bound
to the async context (`ProcessContext`), so several processes can run concurrently. `WorkflowCronjob.execAsync()` runs
the active processes one after another with `executeAsync()`.

## API overview

- `WorkflowManager.getInstance()` / `setInstance(null)` (tests) — `getEntryList()`, `getProcessList()`, `createProcess(start)`
  (not added to the process list), `createSubProcess(start, parent)`, `getActivProcess()`, `setActivProcess()`,
  `runWithActivProcess(p, fn)`, `getGlobalData(name)`, `setGlobalData(name, v)`, `getGlobalDatas()`, `resetGlobalDatas()`.
  Also `Factory.getInstance().getManager('workflow')`.
- `Entry` (abstract): `getId`, `getType`, `getStatus`, `addLink(name, entry|id)`, `getLinks()`, `getLinkObject(name)`,
  `getLinkList()`, `getParamList()`, `setGroupEntryId`, `setDescription`, `setTimeout`, `getTimeWork()`, `getSourceClass()`,
  `getClassName()`, `cast(type)`, `getOriginalSourceObject()`, `acceptLinks()`, `toJson/fromJson`;
  protected `_setStart`, `_setEnd`, `_executeNext`, `_loadGlobalData`.
- `EntryTypeRegistry.register(name, ctor, aliases?)`, `unregister`, `has`, `get`, `create`, `getName`, `getNames`.
  Built-ins: `Start`, `End`, `Connector`, `Equal`, `FieldTo` (+ the PHP class names as aliases).
- `EntryGroup(startId?)`: `toJson/fromJson`, `getEntrys`, `getEntryById`, `getEntrysByType/ByClass`, `checkStructur`.
- `Process`: `execute(params)`, `executeAsync(params)`, `isEnd`, `isWorked`, `getParamList`, `getGlobalData`,
  `getCurrentWorkflowEntry`, `getWorkflowEnd`, `getProcessInfo().getCpuUsage()`.

```ts
import {Action, End, EntryGroup, type EntryExecuteResult, type EntryParams, EntryTypeRegistry, Equal, Start,
    WorkflowManager} from '@stefanwerfling/flowtree';

class Notify extends Action {

    public execute(params: EntryParams): EntryExecuteResult {
        if (!this._setStart(params)) {
            return undefined;
        }

        console.log(`notify ${String(params.customer)}`);

        const entry = this.getLinkObject();

        this._setEnd();

        return this._executeNext(entry, {...params, notified: true});
    }

}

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

process.execute({status: 'paid', customer: 'ACME'});
console.log(process.isEnd(), end.getResult()); // true {status: 'paid', customer: 'ACME', notified: true}

const json = new EntryGroup(start.getId()).toJson();
const copy = new EntryGroup();

copy.fromJson(json);                                    // same graph, new ids
```

## Deviations (fixed PHP bugs / intentional changes)

- `EntryLinkList::getEntryByLink()` tested `if (strcasecmp(...))` (true when the names **differ**), so every
  `getLinkObject(name)` returned the first link with another name — conditions took the wrong branch. Now: case-insensitive equal name.
- `Start::execute()` ignored the result of `_setStart()` (max-execution guard bypassed). Fixed.
- `End::execute()` never called `_setStart()/_setEnd()`: status never END, not counted, `time_work_end` never set
  (the `TYPE_END` branch of `_setEnd` was dead). Now it does (the guard applies to it too).
- `Connector` used the non-existent `$this->_manager` (never executed), `setStart(string)` looked up the old id instead of
  the argument, and the target was not serialized. Now the target is the link `connector` (exported, id-remapped on
  import) resolved through the manager entry list; `getStartId()` added.
- `Entry::_setStart()` timeout fallback `$manager->getGlobalLinkObject()` does not exist: dropped (no `timeout` link →
  continue normally). The timeout had no setter and was not serialized: `setTimeout()/getTimeout()` and an optional
  `timeout` attribute / JSON key (Unix seconds; absent in PHP files). The timeout link is continued via
  `EntryExceptionNext` instead of a nested `execute()` inside `_setStart()` (same end state, works for async).
- `ProcessGlobalData::VAR_ENTRY_EXECUTE_MAX` existed but the limit was hard-coded: the limit is now read from the
  global data (`entry_execute_max`, default 250; `get/setEntryExecuteMax()`).
- `EntryGroup::fromXml/fromJson` called the non-existent `Entry::save()` / `EntryLink::save()` (fatal): dropped.
  Unknown classes threw a plain `\Exception`: now `EntryException` (`UNKNOWN_CLASS`), and all entries are created before
  any is added to the entry list (no half-imported workflows).
- `WorkflowSimpleXml::$_idchanges` was static and never reset, so importing the same workflow twice linked the second
  copy to the entries of the first. The table is reset at the start of every `EntryGroup` import.
- `EntryGroup::fromXml/fromJson` mapped the group id (= old start id) to a fresh id **before** the start registered its
  own new id, so every link back to the start (loops, a `Connector` to the own start) pointed to a non-existent id.
  The group id is mapped after the entries now. All link targets were run through `changeNewId()`, so targets outside
  the import (a `Connector` to another workflow) got a random id: only ids of the import are rewritten now
  (`WorkflowImportIds.getNewId()`, no side effect), other targets are kept.
- `EntryList::getEntry()` searched linearly (and the list storage copies its elements on every read), so every link
  resolution cost O(entries in the manager): an id index (`Map`) is kept by `addEntry()/removeEntry()`, entries put into
  the storage directly are found by the linear fallback and indexed then.
- `EntryParam::fromJson()` did `trim(strval($value))` (arrays became `"Array"`): only strings are trimmed now.
  Imported params with an id get a new id (PHP computed it but never assigned it).
  `UltisString::convertUtf8()` is dropped (JS strings are Unicode).
- `WorkflowManager::getGlobalDatas()` had no `return`. Fixed.
- Active process: `Process::execute()` set the manager's active process permanently, so after a sub-process ran inside an
  entry the parent's next entries wrote into the sub-process. Now the active process is bound to the running
  `execute()` (`ProcessContext`, restored afterwards); outside a run `getActivProcess()` returns what
  `setActivProcess()` set (default null) instead of the last executed process.
- `EntryGroup::_checkStructurEntrys()` recursed endlessly on cycles: a visited set (cycle = ok); `Connector` counts as a
  valid end of a path. `getEntryById()` returns `null` instead of `false`; `EntryPath` skips unknown link targets
  (PHP put `false` into its lists).
- `Equal` (`checkField/checkValue`) and `FieldTo` (`fieldTo`) kept their configuration only in constructor fields, so it
  was lost on export/import: stored as entry params now (`Equal.PARAM_CHECK_FIELD/VALUE`, `FieldTo.PARAM_FIELD_TO`).
  `FieldTo` renames on a copy of the params (PHP arrays are values); `Equal` compares `String(value)`.
- `Entry::cast()` also copies the group id. `getClassName()`/`class` is the registered type name (fallback: JS class
  name); further names can be registered as aliases (the source class keeps the alias). PHP namespace class names are
  not registered: exports of the PHP original have to use the plain type names.
- `EntryExceptionNext::i($entry, $params)` → `EntryExceptionNext.create(entry, params)` / `new EntryExceptionNext(entry, params)`
  (the static side of `Exception.i()` is not compatible); `trigger()` throws without logging.
  Runtime type checks dropped (TS types). `Action/Condition::execute()` ("Override this method!") are abstract.
- Times: PHP `microtime()` strings → float seconds (`getTimeBegin/End(): number | null`); `ProcessInfo` CPU usage from
  `process.cpuUsage().user`. Numeric `ProcessGlobalData` getters return numbers (0 when unset) instead of null.
- `toJson()` returns the object (PHP `toJson(false)`), `fromJson()` takes the object; `isObject()` statics dropped.
- New helpers: `EntryParamList.setParamValue()`, `EntryLinkList.removeLink()`, `EntryList.removeEntry()`,
  `ProcessList.removeProcess()`, `WorkflowManager.setInstance()/runWithActivProcess()`, `Entry._executeNext()`.

## Left out

- Persistence (`save()` calls, storages): entries and processes live in the in-memory `EList` storages.
- **XML** (`toXml()/fromXml()` of entries, params, links, groups and the `WorkflowSimpleXml` helpers): dropped by
  decision, JSON is the only exchange format. XML exports of the PHP original have to be converted to JSON outside flowtree.
- `TYPE_INCLUDE` / `TYPE_TRIGGER` entry types: only the constants exist (no classes in the PHP original either); the
  `set_current_process_to_param` / `current_process` global-data mechanism used by them is ported as is.
- `Start::$_name` is not serialized (as in the PHP original).
- Scheduling of `WorkflowCronjob`: the `Core/Cronjob` base only has `isDue()` / `_updateNextRunDate()`, no cron tab
  parser and no manager — the caller (or flowtree-node) schedules.

## Notes

- Entries are graph nodes shared by all processes of the workflow: entry state (status, times, `End.getResult()`)
  is the one of the last run, as in the PHP original. Per-run state belongs into the params or the global data.
- `WorkflowManager.setInstance(null)` gives a fresh manager.
- Logging: `Core/Logger` — loggers per class name, parent = root `flowtree` (console, WARNING and above). Route the logs
  elsewhere with `Logger.getLogger().setHandlers([...])` (`ILoggerHandler`).

## Tests

`tests/unit/Execution.test.ts` (linear, branching, custom condition, timeout, FieldTo, Connector, groups/paths, cycles,
sub-process, global data, wait/resume + cronjob, max-execution guard, EntryExceptionNext, error paths, async/concurrent,
manager singleton), `Serialization.test.ts` (JSON round-trips, import of foreign exports, error paths, single params/links),
`Registry.test.ts` (custom type registration, aliases, cast).
