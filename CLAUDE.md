# CLAUDE.md

FlowTree is a TypeScript workflow engine. Its format 1 layer (`src/Entry`, `src/Entries`, `src/Process`) was ported
from a discontinued PHP engine of the same author — do not mention that project's name anywhere (code, docs, schemas,
commits); call it "the PHP original" or "format 1". FlowTree is **standalone**: no dependency on logictree
(`/home/swe/Dokumente/Projekte/github/logictree`). The small foundation it needs (Exception, Logger, EList, Time, Utils,
Cronjob, EntryInformation, JSON import/export interfaces) lives in `src/Core/`, reduced to what flowtree uses.
XML support was dropped (2026-12-29): JSON only.

Big picture: flowtree is the core library (schemas, OOP model, API contract, runtime, basic entries) and must stay
usable as a building block in other TypeScript projects. The server (figtree based, cluster of nodes via API keys,
plugins, UI) is the sibling project **flowtree-node** (`/home/swe/Dokumente/Projekte/github/flowtree-node`).
Design: `docs/architecture.md`, `docs/runtime-api.md`. New code (format 2): `src/Schemas` (generated), `src/Model`,
`src/Runtime` (compiler + token runtime), `src/Handlers` (basic entries),
`src/Spi` (store/queue/router/credential interfaces + in-memory defaults), `src/Protocol`, `src/Engine` (ProcessEngine),
`src/Node` (WorkerPool, Node.js only — exported via `flowtree/node`, never from the main index: browser safety).

## Commands

```bash
npm run build        # rm -rf dist && tsc
npm run typecheck    # src + tests (tsconfig.test.json, no emit) — vitest does not type-check
npm run lint         # ESLint 10 flat config (eslint.config.js), add -- --fix to autofix
npm test             # vitest run
npm run schemas      # vtseditor (port 5181): edit schemas/schema.json, generates src/Schemas/
```

Schemas: designed in vtseditor (`vtseditor.json`, source `schemas/`), generated into `src/Schemas/` — never edit the
generated files by hand (not linted). What vts cannot express goes into hand-written validators in `src/Model/`.

Strict TypeScript, ESM, NodeNext → relative imports need explicit `.js` extensions. `dist/` is committed.

## Rules

- Runtime dependencies: only `vts` (OpenSourcePKG, schemas/validation — same as figtree) and Node built-ins;
  in particular no logictree, no figtree. Schemas are part of this project.
- Code text in English (comments, identifiers, logs, errors, docs).
- Same lint style and porting conventions as logictree (`../logictree/CLAUDE.md`, "Hard rules" and
  "Porting conventions" — style reference only): one class per file, PHP class/method names kept,
  `_` prefix for protected/private members, source comment `// Ported from PHP: Workflow/...` on top,
  new files without PHP source start with `// New: ...` (copied ones: `// Copied from logictree: ...`),
  PHP bugs fixed and listed in `docs/porting.md` under "Deviations".
- Structure: `Workflow/Entry/*` → `src/Entry/`, `Workflow/Entry/Types/*` → `src/Entry/Types/`,
  `Workflow/Entries/*` → `src/Entries/`, `Workflow/Process/*` → `src/Process/`, `Workflow/*.php` → `src/`.
  Foundation → `src/Core/`. The id remapping table of `WorkflowSimpleXml` is `src/WorkflowImportIds.ts`.
- Workflow definitions must round-trip through JSON (import → export → import gives the same graph). No XML.
- Tests: Vitest in `tests/unit/`, cover graph execution (start → action → condition branches → end),
  sub-processes, param passing, max-execution guard, serialization round-trips.
