# Status (as of 2026-12-29)

- Format 1 layer (PHP original) fully ported; build, typecheck, lint and 90 tests pass. `dist/` built and committed.
- Only runtime dependency: `vts` (logictree removed 2026-12-29, foundation in `src/Core/`).
- Step 3a done: vts schemas designed with vtseditor (`schemas/schema.json` → `src/Schemas/`, `npm run schemas`),
  format v2 `WorkflowDefinition` + `WorkflowDefinitionValidator`, `WorkflowConverter` format 1 ↔ 2 (`src/Model/`).
- Step 3b done: handler API, `WorkflowCompiler`, token runtime `WorkflowRuntime` (split/join, waits, retry, error
  port, breakpoints, limits, trace, sub-processes, adopt), basic entries in `src/Handlers/`, ProcessState schemas.
- Step 4 done: SPI with in-memory defaults (`src/Spi/`: store, queue, routers, credentials/`Secret`), protocol schemas +
  `Protocol`/`StepResultCodec` (`src/Protocol/`), remote steps in the runtime (`call`/`execute` + `complete()`),
  `StepExecutor`, `ProcessEngine` (`src/Engine/`), `WorkerPool` (`flowtree/node`).
- Step 5 done in figtree: `ClusterQueue` / `RedisClusterQueue` / `MemoryClusterQueue`.
- Step 6 done in flowtree-node (branch `feature/node-server`): MariaDB `ProcessStore`, Redis lease + `ExecutionQueue` adapter,
  AES-256-GCM vault, scrypt users + roles, REST/WS API, UI (bambooo + jsNGraph editor, live processes).
- Validation via vts `SchemaCompiler` (top-level schemas marked "Compiled" in vtseditor), 2–6× faster for valid data.
- Step 7 done in flowtree-node (branch `feature/node-server`): federation — peers with encrypted keys per direction, HMAC-signed
  node API, hello exchange → `PeerDirectory` for the `PlacementRouter`, steps on peers with results posted back.
- Step 8 done: entry plugin contract (`src/Plugin/`), in flowtree-node plugin host (disabled until enabled by an admin,
  applies on restart), Plugins page, example `flowtree-plugin-http` (`HttpRequest`).
- Federation limits: remote step deadline (`REMOTE_TIMEOUT`), cancellable `StepExecutor`, rate limit per peer.
- Plugin isolation: `DelegatedHandler`, `EntryPluginWorkers` (flowtree/node); per plugin in flowtree-node.
- Performance targets met: split 1,000 + join 0.79 ms (runSync) / 0.74 ms (run), chain 0.29 / 0.34 µs per step
  (`npm run bench`).
- Next: open points of federation and plugins (architecture §5.5, §5.6), remote sub-workflows. — `docs/runtime-api.md`, `docs/architecture.md`.
- Details: `docs/porting.md` (file map, execution model, deviations).
