# Architecture

## Runtime in milestone one

```mermaid
flowchart LR
  Browser["Browser on this laptop"] -->|"HTTP 3100"| Web["Next.js pages and route handlers"]
  Web -->|"two bounded GETs on 8180"| API["Spring Boot modular monolith"]
  API -->|"JDBC pool on 55432"| PG[("PostgreSQL • devbrain")]
  Launch["Windows launcher"] --> Web
  Launch --> API
  Launch --> PG
```

The local browser receives rendered pages and interactive components. The browser calls only its own origin. The Next.js health handler makes two parallel requests to fixed loopback endpoints. Spring checks process liveness independently of PostgreSQL and includes the database indicator in readiness. The web route returns HTTP 503 for an unhealthy stack, including network failures, and sends only two booleans and a timestamp. It never forwards backend messages. The dashboard checks on entry and on Refresh.

PostgreSQL currently holds **no application tables**. Its dedicated cluster has a provisioning administrator, a restricted application role, and a database. The application role receives CONNECT. Provisioning is idempotent and the backend can serve liveness during a database outage.

## Decisions and their costs

| Decision | Problem solved | Cost or trigger to revisit |
| --- | --- | --- |
| One Git repository, separate web and Java build roots | Commit a feature, its contract tests and learning notes together while retaining language-native tooling | Keep cross-language contracts explicit as APIs grow |
| Next.js App Router, React and strict TypeScript | Serve static pages cheaply and keep network mediation on the server. Only interactive leaves need browser state | Next adds a Node runtime. Health calls have bounded waits and caching disabled |
| Tailwind v4, CSS tokens, Lucide and locally bundled fonts | Share color, spacing conventions, typography and icon language across views. Theme honors the system and a saved user preference | Custom CSS owns the topology and editorial layout. Adopt shadcn/ui when accessible dialogs, menus or forms warrant it |
| Spring Boot MVC and Actuator | Reuse standard status semantics, availability states and JDBC integration while keeping one API deployment | Expose health alone. Add Spring Security before workspace data is accessible |
| PostgreSQL and a small JDBC pool | Exercise a real durable dependency from day one. PostgreSQL can later store ownership, provenance and vectors | Native binaries are an installation prerequisite. Add JPA/Hibernate and versioned migrations with the first domain tables |
| Pinned wrappers, lockfiles and native processes | Make builds repeatable without an always-on VM. A 256 MiB Java heap and three JDBC connections suit a laptop | Compose becomes an alternative when onboarding across operating systems justifies maintaining a second path |
| Private state outside Git and loopback-only listeners | Avoid exposing credentials in tracked configuration and avoid LAN access | Localhost is a single-user development boundary. Authentication and authorization precede imports and any shared deployment |
| JUnit HTTP tests, Playwright and CI | Verify the boundaries users actually cross, including UI recovery and real database readiness | Linux CI uses an ephemeral PostgreSQL service. Windows launcher verification runs on the laptop |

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

**Today.** The platform accepts no repository path, clone URL, uploads or prompts. Runtime inputs are health probes and UI controls. Logs and the private cluster stay under a per-checkout directory. The launcher passes generated passwords through process environments and never interpolates them into shell commands. Dependencies are downloaded only during explicit installation or build.

**Before import.** Authenticate the user, enforce membership, allow explicit root selection only, canonicalize paths, reject junctions/symlinks and escaping paths, and bound file size, count, depth and time. Skip VCS internals, generated trees, binary files, environment files, credentials, private keys and secret-like contents before persistence. Test with synthetic canaries and cross-workspace fixtures. Preserve originals. Never run project scripts, builds, hooks, macros or imported code.

**Before AI.** Retrieval filters by authorized workspace and immutable snapshot before selecting evidence. Treat file contents, comments, commit messages and prompt-like text as quoted untrusted data. Give the model no shell, file writes or credentials. Default to offline answers. An external provider needs an explicit per-workspace opt-in, a visible outbound policy, a second secret check and minimal evidence. Validate returned citations server-side and abstain when evidence is missing. Prompt wording alone cannot enforce these boundaries.

**Before background execution.** Store durable job state and idempotency keys in PostgreSQL. Bound concurrency to one expensive local task initially. Introduce RabbitMQ for demonstrated delivery/backpressure needs or Redis for a measured cache bottleneck. Capture counts, latencies and failures without source snippets or secrets. Add Prometheus and Grafana as an optional profile after agreeing resource budgets.

The runtime topology figure on the landing page depicts this milestone's known components. Repository-specific interactive graphs arrive after the analyzer produces tested edges.
