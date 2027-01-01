# Feature gaps roadmap: what a complete workflow platform still needs

Status: plan (2027-01-01). Stages F1–F10, in order of importance; each stage lists where the work goes: **core**
(flowtree, browser safe, no dependencies beyond `vts`), **node** (flowtree-node built in: store, HTTP, users, UI),
**plugin** (flowtree-node entry plugin, may run isolated) or **jsNGraph / bambooo** (UI libraries).

## 1. Today

Covered and not repeated here: triggers (manual, Schedule, Webhook, ErrorTrigger, each with a filter), RespondWebhook,
SubWorkflow with outcomes, Wait, Split (with `batchSize`) / Join, list and data entries (E2), messages (E3), Sql and
Code (E4), retry and error port per entry, workflow versions with adopt, encrypted credentials that stay on their
node, run trace with input / output and replay, human tasks with forms and inbox, rights per workflow, federation of
nodes, plugins, retention. The editor already has notes, groups, copy / paste and undo (jsNGraph).

What is missing falls into three groups: data that is not JSON (files), reaching outside systems (auth, API,
integrations), and working comfortably with workflows (test data, operations, teams).

## 2. Stages

### F1 — files and binary data (core + node)

Params stay JSON: a file is a **file reference** `{id, name, mimeType, size}` (schema in core), the bytes live in a
`FileStore` (new SPI interface in core, in-memory default; node: file system or object storage, deleted with the
process / retention).

- core: `FileRef` schema, `FileStore` SPI, `ctx.files` (read / write / delete by reference), limits (max size per file
  and per process);
- core entries: `ExtractFromFile` (CSV, JSON, text → params / list), `ConvertToFile` (list → CSV / JSON / text);
- node: Webhook accepts `multipart/form-data` uploads as file references, HttpRequest can download into a file and
  send a file as body, UserTask / start forms get a file field, download link in the run trace;
- plugin: SendEmail attachments from file params (open point of E3); XLSX and PDF text extraction as a separate
  plugin (needs libraries).

### F2 — auth for outside systems (node)

- generic credential types for HttpRequest: header auth, bearer token, basic auth, query param;
- **OAuth2** credential type: authorization code flow with redirect route `GET /oauth/callback`, client credentials,
  refresh of the access token before a step (stored encrypted, refresh under a lease so only one worker refreshes);
  this is also the base for the "delegation" of `architecture.md` §6.2 (short-lived token for a remote node);
- credential test button ("does it work?") per type.

### F3 — public API and exchange (node + core)

- API keys per user (hashed, with scopes and expiry, revocable), same rights as the user;
- documented REST API for workflows (list, get, create, update, activate), processes (start, list, get, retry,
  cancel) and credentials (metadata only); OpenAPI description generated from the schemas;
- workflow export / import as a JSON file (UI + API + CLI), credentials exported as references only; import maps
  missing credentials and plugins and reports them (core: `WorkflowDefinitionValidator` issues).

### F4 — testing in the editor (core + node + jsNGraph)

- **pinned output**: an entry's output can be pinned from the last run or typed in; a test run uses the pinned
  output instead of executing the entry (core: `RuntimeOptions.pinned` by entry id, never in production runs);
- run a single entry with the params of the last run, and "run from here" (start a test run at an entry with the
  params it got last time);
- disable an entry (passes its params on unchanged) — check what the current `disabled` flags already do.

### F5 — waiting for outside systems (core + node)

- Wait "until called": the token waits for a call to a **resume URL** (`/hook/resume/<token>`, signed, one use,
  expiry), the request body becomes params; optional answer like RespondWebhook;
- Wait "until a form is sent" for people without a login (public form link with the same resume token);
- public start forms (form trigger) without login, with spam limit.

### F6 — combining data (core)

- `Merge`: combine two lists by key (inner / left / outer), by position, or append; unlike `Join` it works on data,
  not on tokens;
- `CompareDatasets`: two lists → ports `onlyA`, `onlyB`, `same`, `different`;
- paced batches: `Split` with a pause between batches (rate limits of outside APIs).

### F7 — small data tools (core)

- `Crypto`: hash (SHA-256 / 512, MD5 for legacy), HMAC (check webhook signatures, with a credential as key), random
  UUID / token, base64 / hex;
- `Convert`: XML ↔ params, HTML → text / Markdown, Markdown → HTML, URL encode / decode.

### F8 — integrations (plugins)

Most asked for first, each as its own plugin with credential type:

- PostgreSQL (the Sql plugin only speaks MariaDB / MySQL) — second driver or own plugin;
- IMAP trigger (new mails as processes, attachments as files with F1) and mail actions (move, mark);
- chat: Slack, Microsoft Teams, Telegram, Matrix (send message, optionally trigger);
- storage: S3 compatible, FTP / SFTP, WebDAV (with F1);
- SSH / execute command (isolated, admin only), Redis.

### F9 — AI (plugins + node)

- `LlmChat`: prompt with placeholders → text or structured params (JSON schema), provider credential;
- `Agent`: LLM with tools, where a tool is a sub-workflow (SubWorkflow with params as tool input), step limit and
  token budget, every call in the run trace;
- MCP client (use tools of an MCP server in the Agent) and **MCP server trigger** (workflows offered as MCP tools,
  auth by API key of F3);
- embeddings / vector store later.

### F10 — operations and teams (node)

- variables per node / environment (`{{vars.x}}`, read only in workflows), secrets as credentials;
- workflows in Git: export to a repository, pull on another node (dev → prod), diff of versions;
- metrics: Prometheus endpoint (runs, errors, durations, queue length, workers), key figures per workflow in the UI
  (runs, failure rate, average duration);
- log streaming to outside targets (syslog, HTTP), audit log of admin actions;
- login by OIDC / SAML / LDAP and two-factor auth (TOTP);
- tags and folders for workflows, search in the workflow list.

## 3. Order and dependencies

F1 comes first because F5 (upload on resume), F8 (attachments, storage) and F9 (documents) build on it. F2 before F8
(most integrations need OAuth2), F3 before F9 (MCP trigger needs API keys). F4, F6, F7 are independent and can be
done in between. F9 may move up if AI becomes the main goal.

## 4. Status

| Stage | Status |
|---|---|
| F1 files | open |
| F2 auth | open |
| F3 API | open |
| F4 testing | open |
| F5 waiting | open |
| F6 combining | open |
| F7 data tools | open |
| F8 integrations | open |
| F9 AI | open |
| F10 operations | open |
