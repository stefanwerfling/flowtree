# UI roadmap: configuring without JSON

Status: plan (2026-12-31). Phases U1–U7, executed in order unless noted. Each phase lists where the work goes:
flowtree (core: schemas, handlers, analysis), bambooo (generic widgets), jsNGraph (graph / charts), flowtree-node
(server API + UI).

## 1. Why

The flowtree-node UI works, but it is hard to use:

- entry settings are free text and JSON (`field: "order.total"`, `{{params.a.b}}`, `values`, placement, meta);
- the process detail stacks nine cards, half of them engine internals (tokens, joins, state JSON, hash, revision);
- the lists show technical columns (tokens, stop reasons, tenant, parent) instead of what a user asks (how far, where,
  errors, who).

The PHP original (format 1) and current visual workflow tools both hide the engine and let users pick values instead of typing them.

## 2. Comparison

| Area | PHP original | Visual workflow tools | flowtree-node today |
|---|---|---|---|
| Lists | multi-line cells (name / workflow / last entry), progress bar, errors in red, runtime, responsibles; sub-processes as tree; context menu, double click opens | name, tags, updated, active switch; executions: status, start, duration | 12 technical columns, separate filter card |
| Editor | library tree with search, drag to canvas; "add next entry" on a free port with suggested follow-up types; note as node tooltip; validity dot; documentation per entry | "+" with search, node = icon + name + subtitle | palette with filter, drag, "+" on free ports (no suggestions) |
| Entry form | hand-written template per entry | generated from the node's declared fields | generated from `configSchema` (vts) — the best starting point of the three |
| Field value | **value source picker** (fixed value / parameter from list / user / file / date / text block) on almost every field | fixed / expression toggle, drag a field from the input data | free text |
| Placeholders | **chips** in a rich text field (`{{name}}`), inserted by button, edited by click | expression editor with autocomplete and live preview | typed by hand |
| Known values | entries **register their output params** with description; the picker lists all params of the workflow (graph order ignored) | real data of a test run | none: handlers declare inputs (`configSchema`), not outputs |
| Conditions | AND/OR group builder, rows `[picker] [operator] [picker]`, readable summary | builder with typed operators | path text + operator + JSON value |
| Key/value | table key → picker with description | "add field" list | JSON |
| Settings | tabs note / params / style / timeout as selects / log | few, hidden | 11 rows incl. ms and Unix seconds, JSON |
| Process view | tabs: overview (status, progress, last entry, errors, runtime, responsibles), workflow, log, params | the graph; click a node = its input / output | nine stacked cards, 20 header fields |
| On the graph | bubbles with running processes per node, red on errors | checks + item counts | status badges |

## 3. Principles

1. **Pick, don't type.** Every config value that can come from the process gets the value picker; free text stays
   possible (a fixed / expression toggle).
2. **Only what is there.** The picker offers the params available *at this entry* (upstream outputs, start form,
   task forms), not every param of the workflow (the PHP original's gap).
3. **Declared, not hand-written.** Forms stay generated from `configSchema`; schema hints (`x-ft` style, see U2) say
   which widget a field gets. A plugin entry gets the same comfort without UI code.
4. **Business first, internals on demand.** Status, progress, where, who, errors in front; tokens, joins, JSON, hash in a
   "Technical" tab.
5. **Modern look.** See section 5; applied in every phase, not as a separate big bang.

## 4. Phases

### U1 Output params (flowtree core + flowtree-node API)

- Schema `ParamSpec` (`path`, `type`, `description?`, `source?` entry id, `partial?` not on every incoming path).
- `EntryHandler.params?(config, input, port)`: the params leaving on `port` given the params arriving; default
  pass-through. Implemented by Start (form fields), Set (keepOnly / copy / values / remove), FieldTo, Split (`as`,
  `asIndex` on `item`), Join (merge key), Aggregate, SubWorkflow (`as`), UserTask (`resultKey` with outcome, values per
  form field, by, at). Plugins can implement it the same way.
- `WorkflowParams.analyze(definition, registry)`: data flow over the graph (union at joins of paths, fix point for
  loops) → params arriving at / leaving each entry, with the source entry.
- flowtree-node: `POST workflow/params` (definition → params per entry); the entry dialog shows "Available values" (a
  first read-only view, the picker follows in U2).

### U2 Value picker + placeholder chips (bambooo + flowtree-node)

- bambooo `ValuePicker`: a field showing the value as text or as a chip; click opens tabs fixed value / param (tree of
  the available params with type and source, search) / user / group / credential / date / text block. Produces either
  a literal or a reference.
- bambooo `TemplateInput`: text (single / multi line) with `{{…}}` chips; insert button + `{{` autocomplete; a click on
  a chip re-picks.
- Schema hint for vts fields (description tag or a sidecar map per handler): `path` (param path picker), `template`
  (chips), `value` (picker), `duration`, `user`, `group`, `workflow`, `credential`. `VtsSchemaForm2` maps hints to
  widgets.

### U3 Condition builder + key/value + typed inputs

- Condition / Switch: group builder (AND / OR, nested), rows `[picker] [operator by type] [picker]`, readable summary;
  needs a schema extension for groups (Condition keeps its flat form as one row).
- Set / FieldTo: key/value table (target path → picker); no JSON.
- Duration (number + unit), date/time instead of ms / Unix seconds; placement and meta as forms.

### U4 Entry inspector

- Side panel in the editor instead of a modal (as in modern editors): tabs Entry / General (label, note, on error,
  timeout, retry) / Advanced (version, placement, breakpoint, meta) / Docs.
- Note shown as tooltip on the node; docs text per entry type (handler `docs`, markdown).
- Input / output preview from the last run (trace `params` / `output`) next to the form.

### U5 Process view

- Tabs: Overview (status, progress, current entry, errors, runtime, open tasks, responsibles) / Flow (graph + run
  timeline; click a node = its input / output) / Log / Data (params as table) / Technical (tokens, joins, JSON, hash,
  revision, owner node).

### U6 Lists

- Processes: progress, name / workflow / current entry in one cell, status, errors, runtime, responsibles; filters in the
  header; child processes expandable; row click opens.
- Workflows: description, active processes, last run, start button.

### U7 Later

- Suggested follow-up types on a free port; test-run values as preview in the picker; workflow templates.

## 5. Modernisation (cross-cutting)

- Fewer cards, more tabs and whitespace; one primary action per view, the rest in a menu.
- Consistent page header (title, status badge, actions) and empty states with a hint and an action.
- Typography: one font size scale, muted secondary text, monospace only for ids / code.
- Inline editing where cheap (labels, notes); side panels instead of stacked modals.
- Icons + colour only with meaning (status, errors); dark mode via the bambooo theme tokens.

## 6. Status

- U1 done (2026-12-31): flowtree schema `ParamSpec` / `ParamType` (`Workflow/Params`), `EntryHandler.params()`,
  `ParamSpecs`, `WorkflowParams.analyze`, implemented by the basic handlers (see `runtime-api.md` §3); flowtree-node
  `POST workflow/params` and the entry dialog tab "Available values" (tree with type, label, source, "not always
  set", search, click copies `{{params.path}}`). Open: entries of isolated plugins pass params on unchanged (the
  handler runs in a worker; `params()` would need a worker call or a manifest declaration).
- U2 done (2026-12-31): schema `ConfigFieldHint` / `ConfigWidget` (path, paths, template, templateText) and
  `EntryHandler.configHints` (Condition, Switch, Split, Aggregate: field; Set: remove, keepOnly; UserTask: title,
  description, assignees.expression); bambooo `PathPicker`, `PathListInput`, `TemplateInput` (chips) and
  `VtsSchemaForm.fieldFactory`; flowtree-node `ParamWidgets` maps the hints, the UserTask form uses the widgets
  (title, description, users from params, due param), the HttpRequest plugin declares hints and `params()`.
  Deviation: no tabbed "value source" picker yet — fields that take a literal or a param need runtime support for
  references (U3, together with the condition builder).
- U3 done (2026-12-31): Condition schema `valueFrom` (compare with another param), `match` all/any and `rules` with one
  level of groups (`ConditionRule`, `ConditionLeaf`, checked in `compile()`); widget hints `seconds`, `milliseconds`,
  `timestampMs`, `valueMap`, `copyMap`, `renameMap` (Set, FieldTo, Wait, Join). bambooo `DurationInput`,
  `LiteralInput` (fixed value with type), `KeyValueInput`, `PathPicker.allowNew`; flowtree-node
  `ConditionConfigForm` (rule builder) and table / duration / date widgets in `ParamWidgets`.
  Open from U3: Switch cases as a builder, operators by param type, readable summary of the rules, placement and
  meta as forms, readable field labels in the generated forms (with U4).
- U4 done (2026-12-31): the entry editor is a panel beside the graph (flowtree-node `EntryInspector` with bambooo
  `SidePanel`; Apply / Reset, unapplied changes are asked for before switching, closing or saving the workflow; the
  modal stays for the read-only process view). Tabs Parameters / Available values / General (label, note, on error,
  time limit and retry with durations) / Advanced (version, breakpoint, deadline as date, placement as form, meta) /
  Credentials / Docs. `ConfigFieldHint.label` (all basic entries and the HTTP plugin; German texts for the known
  labels), widget `textMap`, `EntryHandler.docs` (rendered by bambooo `MarkdownText`), `EntryUi.note` shown as a marker
  and tooltip on the node (jsNGraph `WorkflowNodeData.note`).
  Open from U4: input / output preview of the last run next to the form (moves to U5 with the process view, it needs
  the trace of a run), enum values with readable names in the generated forms, isolated plugin entries do not pass
  hints and docs yet.
- U5 done (2026-12-31): process view in tabs Overview (one sentence per branch: where it waits and for whom, what
  failed, link into the flow; progress by entries reached when run data is on; duration since the start while it runs;
  tasks, child processes) / Flow (graph beside the run data of the clicked entry, run timeline) / Data (values of the
  branches, result, global, meta as bambooo `ValueTable` with the start form labels, JSON on demand) / Log (trace) /
  Technical (ids, hash, revision, counters, joins, tokens). Open from U5: input / output preview in the workflow
  editor (needs a chosen run), progress without run data shows nothing.
- U6 done (2026-12-31): process list with several lines per cell (workflow, where each branch is, first error, short
  id; status with progress by entries reached; who is responsible for the open tasks; start and duration, due time),
  only top-level processes unless filtered, child processes expandable in place, a click on the row opens the process,
  filters in the header (status buttons, workflow, id; stop reason and entry under "More filters"). Workflow list:
  description, active and failed processes (links into the filtered process list), last run, start button, row click
  opens the editor. Summary columns of the process table (began, ended, run time, reached, error) are filled on save,
  rows saved before show no progress until their next save.
- U7 done (2026-12-31): "+" on a free port opens a picker with suggested types first (what follows this port in the
  stored workflows, then defaults by the port name; `workflow/followups`), all fitting types by category with search;
  the value pickers and the "Available values" tab show the values of the latest run with run data
  (`workflow/sample`, needs process_read); "New workflow" starts from a template (blank, approval, process a list,
  wait for an event). `EntryHandler.split` silences the join warning after a split. Still open: Switch rule builder,
  readable enum names, isolated plugin hints / docs, German entry docs.
- After U7 (2026-12-31): Switch cases with an operator, another value (valueFrom) or rules of their own (`SwitchCase.op`,
  `valueFrom`, `match`, `rules`; `field` optional), case builder in the node UI; readable names of enum choices in the
  generated config forms.
- Input / output view (node UI): the latest run on the editor canvas (status per entry, tokens per connection), a
  process started in the editor is shown as it runs; input and output of an entry side by side with the ports taken
  and the values changed. Needs the trace mode "params". Still open: isolated plugin hints / docs, German entry docs.
