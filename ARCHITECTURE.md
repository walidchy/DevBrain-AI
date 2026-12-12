# Architecture

## Foundation runtime (milestone one)

```mermaid
flowchart LR
  Browser["Browser on this laptop"] -->|"HTTP 3200"| Web["Next.js pages and route handlers"]
  Web -->|"two bounded GETs on 8180"| API["Spring Boot modular monolith"]
  API -->|"JDBC pool on 55432"| PG[("PostgreSQL • devbrain")]
  Launch["Windows launcher"] --> Web
  Launch --> API
  Launch --> PG
```

The local browser receives rendered pages and interactive components. The browser calls only its own origin. The Next.js health handler makes two parallel requests to fixed loopback endpoints. Spring checks process liveness independently of PostgreSQL and includes the database indicator in readiness. The web route returns HTTP 503 for an unhealthy stack, including network failures, and sends only two booleans and a timestamp. It never forwards backend messages. The dashboard checks on entry and on Refresh.

Milestone one provisioned an empty database and separate administrator and runtime roles. Milestone two adds the catalog below. Health remains independently accessible during database outages.

## Decisions and their costs

| Decision | Problem solved | Cost or trigger to revisit |
| --- | --- | --- |
| One Git repository, separate web and Java build roots | Commit a feature, its contract tests and learning notes together while retaining language-native tooling | Keep cross-language contracts explicit as APIs grow |
| Next.js App Router, React and strict TypeScript | Serve static pages cheaply and keep network mediation on the server. Only interactive leaves need browser state | Next adds a Node runtime. Health calls have bounded waits and caching disabled |
| Tailwind v4, CSS tokens, Lucide and locally bundled fonts | Share color, spacing conventions, typography and icon language across views. Theme honors the system and a saved user preference | Custom CSS owns the topology and editorial layout. Adopt shadcn/ui when accessible dialogs, menus or forms warrant it |
| Spring Boot MVC and Actuator | Reuse standard status semantics, availability states and JDBC integration while keeping one API deployment | Expose public probes. Authenticate catalog requests using the launcher’s per-session local capability |
| PostgreSQL and a small JDBC pool | Exercise a real durable dependency from day one. PostgreSQL can later store ownership, provenance and vectors | Native binaries are an installation prerequisite. Use explicit versioned SQL and JDBC batches for the catalog. Revisit ORM mapping when behavior-rich domain entities justify it |
| Pinned wrappers, lockfiles and native processes | Make builds repeatable without an always-on VM. A 256 MiB Java heap and three JDBC connections suit a laptop | Compose becomes an alternative when onboarding across operating systems justifies maintaining a second path |
| Private state outside Git and loopback-only listeners | Avoid exposing credentials in tracked configuration and avoid LAN access | Localhost is a single-user development boundary. Authentication and authorization precede imports and any shared deployment |
| JUnit HTTP tests, Playwright and CI | Verify the boundaries users actually cross, including UI recovery and real database readiness | Linux CI uses an ephemeral PostgreSQL service. Windows launcher verification runs on the laptop |

## Repository intelligence (implemented)

```mermaid
flowchart LR
  Owner["Windows account + private launcher link"] --> Browser
  Browser -->|"Same-origin cookie"| Next["Next.js catalog proxy"]
  Next -->|"Per-launch bearer"| API["Spring catalog API"]
  API -->|"Register and enqueue transaction"| DB[("PostgreSQL catalog")]
  DB --> Worker["One scheduled Java worker"]
  Worker -->|"Pinned, read-only handles"| Repo["Authorized local Git tree"]
  Worker -->|"Atomic metadata publication"| DB
  API -->|"Indexed file ID and verified hash"| Repo
```

**Authorization.** The Windows account controls the owner-only state directory. A new random capability per launch unlocks one local catalog. The browser exchanges a URL fragment for an HttpOnly, SameSite=Strict session cookie. Next validates the Host and mutation Origin, limits JSON request bodies, and proxies only catalog resources to a fixed loopback endpoint. Spring checks the bearer on every catalog operation. Source previews require both repository and file IDs and repeat the filesystem policy. An archive blocks previews and further indexing. One owner can access every repository in this catalog. Separate accounts, membership and shared workspaces require a future authorization design.

**Storage and migrations.** The milestone-one database used a psql bootstrap script and had no migration framework. The launcher now applies numbered, transactional SQL migrations as its provisioning role and records versions. The application role has DML privileges on catalog tables, no schema-creation privilege and no migration-table access. JDBC batch writes and a transaction fit whole-index publication. This avoids an additional persistence framework or broker.

```mermaid
erDiagram
  REPOSITORY ||--o{ SCAN : records
  REPOSITORY ||--o{ INDEXED_FILE : contains
  REPOSITORY ||--o{ TECHNOLOGY : supports
  REPOSITORY ||--o| STATISTICS : summarizes
  REPOSITORY ||--o| GIT_METADATA : describes
```

The canonical root has a unique key. File rows have stable UUIDs, unique repository-relative paths, SHA-256, size, language, line count, modification time and detection evidence. Technology rows carry a confidence label and evidence. Statistics store aggregate counts, file-language distribution and structure flags. Git metadata records branch, HEAD, sanitized origin and up to eight first-parent commit summaries. Deleting a registration cascades through these database relationships. No catalog component writes to an imported working tree.

**Scanning and concurrency.** Registration creates its first Pending scan in the same transaction. A partial unique index permits one Pending or Scanning job per repository. The worker claims jobs from PostgreSQL and releases the HTTP request thread. It publishes visited/indexed counters during traversal. A successful transaction publishes metadata and counts alongside the Completed transition. Failed or Cancelled jobs retain the previous published inventory. On service restart the worker fails interrupted Scanning jobs and can claim Pending ones. UI polling reads those persisted states.

**Incremental indexing.** Each scan reads and hashes eligible files, including files whose timestamps have stayed constant. A hash match reuses line counts and detection evidence. Modified rows are upserted, removed paths are deleted and aggregate results are rebuilt at publication. Source contents are transient. The indexed tree covers the current working tree, including eligible uncommitted files. HEAD identifies the accompanying Git metadata and cannot reproduce uncommitted bytes. Preview reopens the indexed path, reapplies ignore and secret checks, and returns a conflict if the hash differs.

**Filesystem boundary.** The scanner rejects relative roots, traversal, network paths and linked roots. On Windows, JNA supplies the reparse flags and non-delete-sharing directory handles missing from portable NIO. On Unix, SecureDirectoryStream opens descendants relative to directory handles. The worker skips nested repositories and virtual environments, applies nested JGit ignore rules and limits admitted extensions, bytes, entries and depth. A bounded Git reader accesses specific records and never loads Git hooks, config includes or object alternates. Supported commit objects are verified against their IDs. Source reaches React as escaped text and bundled token highlighting.

**Technology evidence.** A declared package under the expected manifest section confirms a dependency declaration. Extensions identify source languages. A workflow path confirms configuration presence even when its bytes are withheld. Configuration signatures and pyproject string matches are labeled heuristic. These signals do not establish runtime usage. The UI derives its expandable directory tree from approved file paths and reports structure flags separately, including empty test directories observed during traversal.

### Versioned local API

All paths below start at `/api/v1/repositories`. The browser uses the same path on its own origin. JSON data and source responses use `no-store`.

| Method and suffix | Result |
| --- | --- |
| GET / · POST / | List the owner’s catalog or authorize an absolute Git root with optional name and description |
| GET /{id} · PATCH /{id} · DELETE /{id} | Read identity, set archived state or remove derived data |
| POST /{id}/scans · GET /{id}/scans | Queue a scan or list the latest 30 scan records |
| GET /{id}/scans/{scan} · DELETE /{id}/scans/{scan} | Read a specific scan or request cancellation |
| GET /{id}/statistics · /{id}/technologies · /{id}/git | Read independently inspectable published facts |
| GET /{id}/tree | Get the bounded list of indexed paths and file metadata |
| GET /{id}/files/{file} · /{id}/files/{file}/content | Read scoped metadata or hash-verified UTF-8 content |

## Web interface and session boundaries

The public homepage serves a recorded scan of a disposable Git fixture. Selecting a file or technology in that demo reads bundled fixture data. A public visit requires neither a repository token nor access to the private catalog.

```mermaid
flowchart LR
  Home[Public homepage] --> Demo[Bundled fixture and screenshot]
  Layout[Dashboard layout] --> State[WorkspaceData]
  State --> Catalog[Same-origin catalog API]
  Layout --> Shell[WorkspaceShell]
  State --> Shell
  Shell --> Views[Library and repository routes]
  Views --> Explorer[On-demand SourceExplorer]
  Explorer --> Catalog
```

The shared layout keeps navigation available while changing repository routes. One workspace provider supplies the collection to search, the selector, the table and the activity feed. The repository view requests its own authorized detail and fetches source bytes when a file is selected. Loading the explorer on demand keeps its code off the public landing path. The native modal dialog supplies browser focus containment across registration, navigation and confirmations.

Theme and rail preferences can live in browser storage. The launcher key is exchanged for an HttpOnly, SameSite=Strict API cookie. The account lock endpoint expires it after a same-origin check. React renders file tokens as text. Next.js restricts frame ancestors, connections, base URLs, forms, fonts, images, objects and workers. Adding a script nonce policy requires separate hydration and caching verification. Self-hosted fonts and a local WebP product capture avoid third-party asset requests.

The shared dashboard layout serves Overview, Repositories, Runtime health and repository detail routes. The browser shell maps the older `/dashboard#repositories` and `/dashboard#health` bookmarks to the dedicated routes. The Repositories page mounts the import form using a pending path held in workspace context. Launcher sign-in fragments continue through the session exchange.

## Syntax indexing and dependency evidence

```mermaid
flowchart LR
  Catalog[Read-only catalog scan] --> Preview[Recheck allowed path and SHA-256]
  Preview --> Child[One bounded parser process]
  Child --> Validate[Validate hash, shape and line bounds]
  Validate --> Publish[Publish within the scan transaction]
  Publish --> Outline[Symbol outline and import evidence]
  Outline --> Preview
```

Spring sends authorized UTF-8 bytes over stdin to Python 3.13 AST or TypeScript 5.9.3. It selects an executable, script and mode from the trusted DevBrain install. The child directory is the analyzer directory. The child receives a cleared environment apart from Windows SystemRoot, capped input and output, and a six-second deadline. Node has a 96 MiB JavaScript heap setting. A single scan worker starts one parser at a time. A per-file subprocess keeps the JVM and the parser lifecycle separate. Its startup cost is visible in the measurements. There is no persistent parser service to launch.

Migration 003 creates one syntax-run row per scan and one analysis document per indexed file. Each successful JSON document holds the parser version, file hash, definitions, parent ordinals and import/export bindings. The current view excludes failed attempts and stale hashes. Failed parses keep prior facts internally and remove them from current search and outline. An unchanged successful file reuses the document if the parser contract also matches. The content endpoint independently verifies the current working-tree bytes before highlighting a range.

The dependency view resolves literal relative imports and selected re-exports against indexed paths. Explicit matching paths are confirmed. Extension and package candidates are heuristic, and multiple matching paths are ambiguous. Node built-ins are external. Other unresolved imports keep their original declarations. No resolver reads outside the index or executes project configuration.

The ACL-protected launcher link grants a fresh opaque session. The API stores its expiration in process memory. Next.js holds the token in an HttpOnly, SameSite=Strict loopback cookie. Locking revokes it at the API, and restarting revokes all sessions. The launcher link itself remains valid for that launcher run.

## Search and engineering records

Explorer keeps the typed symbol query in the browser. A retry repeats the same repository-scoped request, and a superseded request cannot update the current results. Opening a result still verifies its file hash before showing the source range.

The job worker builds a versioned PostgreSQL text index of authorized contents alongside the syntax index. Each chunk spans up to 32 lines with four lines of overlap. CamelCase and underscore identifiers are split before PostgreSQL stems terms and ranks results with `ts_rank_cd`. Search matches by repository, current file hash, language and optional path. Source previews go through the same read-only verification path as symbol navigation. The lexical index has per-file and aggregate work budgets and keeps tokens and line metadata instead of duplicate source text.

The repository workbench keeps the opened Search panel mounted while the user inspects other views in that repository. Search inputs and results live in the panel for that visit. A refreshed tree can make a retained result stale, so each result compares its recorded hash with the current file metadata before offering a source preview.

### Local assistant retrieval

The repository assistant combines the existing lexical ranking with exact cosine search over local Ollama `qwen3-embedding:0.6b` vectors. The embedding model returns 1,024-dimensional vectors. Source vectors and query vectors use the same local model; source indexing is initiated by the user and processes at most 96 chunks or 1 MB of source text per request, with no more than eight inputs per Ollama call. The `catalog.ai_embedding` table stores JSONB vectors with repository/file ownership, file hash, Git revision, chunk line span and model. Search filters to the authorized repository, current file hash and current lexical chunk version before rank fusion (reciprocal-rank fusion, constant 60). Exact cosine ranking is computed in Java; no vector extension or remote provider is used.

The assistant returns retrieved passages separately from the evidence IDs the model explicitly cites. The server discards citation IDs not present in the retrieved set and does not synthesize missing citations. The UI warns when an answer is uncited and makes stale source locations unavailable. This validates citation identity and location metadata only; it does not prove semantic relevance or claim-level support. A model-generated response can still be incorrect.

The browser exposes repository knowledge counts and a repeatable, bounded indexing action. Each request handles at most 16 chunks and 1 MB of source text to keep local model work within the API request budget. API requests remain same-origin mediated with the existing session capability. Imported trees stay read-only. Semantic relevance metrics and answer faithfulness remain unverified until a labeled evaluation corpus is built.

The Quality view derives function length and parameter count from published syntax facts. The Documentation view joins last-index metadata and observed technology evidence into a locally editable Markdown draft. The Improvements view stores owner-authored tasks in a separate table linked to the repository. Removing the catalog entry cascades to its tasks and derived data.

The implemented assistant uses a shared `LocalOllama` HTTP client for model discovery and inference. Before sending source to the local service, chat and embedding requests verify the model's respective capabilities. Provider configuration accepts a loopback origin.

## Intended architecture through day 60

```mermaid
flowchart TD
  UI["Next.js workspace, React Flow, Monaco"] --> Core["Spring API: authentication, workspace authorization, orchestration"]
  Core --> Store[("Postgres metadata, jobs, findings, pgvector")]
  Core --> Inputs["Permission-checked local or GitHub snapshot"]
  Inputs --> Filter["Path, size, binary and secret filters"]
  Filter --> Snap["Private, immutable safe source snapshot"]
  Core --> Job["Workspace-scoped job"]
  Job --> Worker["Bounded Python analyzer: AST, graph, CPU embeddings"]
  Worker --> Snap
  Worker --> Core
  Core --> Retrieval["Scoped search and evidence builder"]
  Retrieval --> Store
  Retrieval --> Answer["Offline extractive answer or explicitly enabled provider"]
  Answer --> Verify["Validate snapshot, path and line range before display"]
```

Java owns authorization, durable writes and job transitions. Python starts as an explicitly invoked analyzer over bounded data because AST, Tree-sitter, Sentence Transformers and NetworkX have suitable libraries there. Add FastAPI only when the persistent model or worker needs a process boundary and measured startup costs justify it. Next.js owns presentation. Analyzed repositories never become the platform's working directory. A repository connector produces a pinned read-only snapshot and every derived record points to that revision.

## Planned data relationships

The following is the target logical model. Migrations and persistence tests arrive alongside each feature.

```mermaid
erDiagram
  ACCOUNT ||--o{ MEMBERSHIP : has
  WORKSPACE ||--o{ MEMBERSHIP : authorizes
  WORKSPACE ||--o{ REPOSITORY : owns
  REPOSITORY ||--o{ SNAPSHOT : versions
  SNAPSHOT ||--o{ SOURCE_FILE : contains
  SOURCE_FILE ||--o{ SYMBOL : declares
  SOURCE_FILE ||--o{ CHUNK : segments
  CHUNK ||--o{ EMBEDDING : represents
  SOURCE_FILE ||--o{ DEPENDENCY_EDGE : originates
  SOURCE_FILE ||--o{ FINDING : locates
  WORKSPACE ||--o{ JOB : schedules
  SNAPSHOT ||--o{ REPORT : documents
  SNAPSHOT ||--o{ EVAL_RUN : evaluates
```

Every workspace-owned row carries its workspace ID. Composite foreign keys constrain child rows to parents in the same workspace. An edge records its source, optional resolved target and unresolved import text. Chunks and findings keep snapshot ID, relative path, and inclusive line range. Store embedding model/version and content hash for selective refresh. Search, jobs, caches, citations and exports must enforce the caller's workspace at the point of access.

## Trust boundaries and release gates

**Current boundary.** Local import is available to the authenticated catalog owner under the filesystem boundary above. Multi-user deployment remains gated on membership checks and isolation tests. Imported text is inert data. No model or external provider receives repository content.

**Before AI.** Retrieval filters by authorized workspace and immutable snapshot before selecting evidence. Treat file contents, comments, commit messages and prompt-like text as quoted untrusted data. Give the model no shell, file writes or credentials. Default to offline answers. An external provider needs an explicit per-workspace opt-in, a visible outbound policy, a second secret check and minimal evidence. Validate returned citations server-side and abstain when evidence is missing. Prompt wording alone cannot enforce these boundaries.

**Before scaling background execution.** One native worker now uses persisted scan states. Add job leases and explicit retry semantics before supporting multiple workers. Introduce RabbitMQ for demonstrated delivery/backpressure needs or Redis for a measured cache bottleneck. Capture counts, latencies and failures without source snippets or secrets. Add Prometheus and Grafana as an optional profile after agreeing resource budgets.

The runtime topology figure on the landing page depicts the three platform components. Repository-specific interactive graphs arrive after the analyzer produces tested edges.
