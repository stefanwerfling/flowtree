# Status (as of 2026-12-29)

- Format 1 layer (PHP original) fully ported; build, typecheck, lint and 90 tests pass. `dist/` built. **Not committed or pushed yet.**
- Only runtime dependency: `vts` (logictree removed 2026-12-29, foundation in `src/Core/`).
- Step 3a done: vts schemas designed with vtseditor (`schemas/schema.json` → `src/Schemas/`, `npm run schemas`),
  format v2 `WorkflowDefinition` + `WorkflowDefinitionValidator`, `WorkflowConverter` format 1 ↔ 2 (`src/Model/`).
- Step 3b done: handler API, `WorkflowCompiler`, token runtime `WorkflowRuntime` (split/join, waits, retry, error
  port, breakpoints, limits, trace, sub-processes, adopt), basic entries in `src/Handlers/`, ProcessState schemas.
- Step 4 done: SPI with in-memory defaults (`src/Spi/`: store, queue, routers, credentials/`Secret`), protocol schemas +
  `Protocol`/`StepResultCodec` (`src/Protocol/`), remote steps in the runtime (`call`/`execute` + `complete()`),
  `StepExecutor`, `ProcessEngine` (`src/Engine/`), `WorkerPool` (`flowtree/node`).
- Step 5 done in figtree: `ClusterQueue` / `RedisClusterQueue` / `MemoryClusterQueue`.
- Step 6 done in flowtree-node (uncommitted there): MariaDB `ProcessStore`, Redis lease + `ExecutionQueue` adapter,
  AES-256-GCM vault, scrypt users + roles, REST/WS API, UI (bambooo + jsNGraph editor, live processes).
- Next: step 7 (federation: registry, API keys, routing, remote executor); open in flowtree: performance (split 1000 +
  join 2.5–4 ms vs. target ≤ 1 ms), remote sub-workflows (schemas only). — `docs/runtime-api.md`, `docs/architecture.md`.
- Details: `docs/porting.md` (file map, execution model, deviations).
