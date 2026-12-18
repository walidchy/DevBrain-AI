# Sixty-day development roadmap

Ten six-day learning milestones, with a usable release at each boundary. Days are work sessions, so the schedule can move with coursework. Progress against the expanded release is tracked in the [implementation matrix](docs/status.md).

**Cadence for every milestone.** Day one studies the concepts using the previous release. Day two records the architecture decision, threat boundary, acceptance cases and expected cost on the laptop. Days three and four implement a narrow end-to-end feature. Day five runs automated tests and the manual journey. Day six updates the five project documents, traces the actual source with examples in LEARNING.md, completes the exercise and records evidence and limitations in PROGRESS.md. Create the milestone Git commit only after verification passes. Never push or edit an analyzed repository.

| Days | Milestone and functional deliverable | Acceptance journey |
| --- | --- | --- |
| 01–06 | 1 · Workbench foundation | Launch the stack, open the dashboard, verify readiness |
| 07–12 | 2 · Repository intelligence | Register an authorized Git directory, inspect evidence and explore verified source |
| 13–18 | 3 · Source indexing and syntax | Open a Python symbol at its recorded lines |
| 19–24 | 4 · Architecture explorer | Follow a dependency edge to source |
| 25–30 | 5 · Git and GitHub integration | Import a permitted revision and inspect its history |
| 31–36 | 6 · Semantic code search | Retrieve cited chunks with a natural-language query |
| 37–42 | 7 · Grounded code assistant | Ask a question, verify citations, observe abstention |
| 43–48 | 8 · Quality, security and debt | Triage a reproducible static finding |
| 49–54 | 9 · Documentation and evaluation | Generate a cited report and score retrieval |
| 55–60 | 10 · Jobs, observability and release | Resume a job and reproduce the release on the laptop |

### 1 · Workbench foundation

**Concepts and design.** Process boundaries, HTTP status contracts, configuration isolation and least-privilege SQL roles. Use a native database and one Java API to fit the laptop.

**Build and read.** Implement the Next.js landing page and dashboard, Spring probes, Windows launcher, credential provisioning, tests and documentation. Follow a refresh from HealthPanel through the route handler to Actuator.

**Verify and practice.** Exercise the unavailable database case in JUnit, both viewport sizes in Playwright, and the launcher in Windows. Predict each probe's behavior when a dependency fails. Limit the release to a local empty workspace.

### Product design checkpoint · Foundation and repository surfaces

The product-quality checkpoint applies to the foundation and every available repository view. The repository-intelligence implementation was already present when the redesign began. Its separate design commit covers the public demo, shared workspace shell, catalog, explorer, keyboard commands and recovery states. Compare the real browser captures and reproduce the layout checks in the [design review](https://github.com/walidchy/DevBrain-AI/blob/20ef1f8697d4a796041f26ecca0ad4f46e139025/docs/product-design.md). Future functional milestones inherit the [design system](DESIGN_SYSTEM.md) and its acceptance criteria.

The workspace navigation links directly to the repository catalog and runtime health pages, including from the mobile drawer and command palette.

The source search journey includes retrying a failed request, opening a result in Explorer, and returning to the same result without losing the query and filters.

### 2 · Repository intelligence

**Concepts and design.** Canonical paths, anchored directory access, DFS, hashes, relational ownership and local authorization. The single Windows account owns the catalog. Numbered SQL migrations and JDBC batches extend the native database bootstrap. Multi-user membership and ORM mapping remain future decisions.

**Built and studied.** Register, refresh, archive, restore and remove repositories. A bounded worker indexes safe text and records Git history, technologies, statistics and change counts. The explorer reads by repository/file IDs and verifies current bytes against the published hash. Follow the implementation from RepositoryApi to Catalog, ScanWorker and RepositoryScanner.

**Verified and practiced.** JUnit fixtures cover ignores, links, limits, hashes and evidence. Playwright exercises real import, change detection, failed-scan recovery, archive and removal. Measurements from LifeOS, AutoSphere and Sentinel AI are in PROGRESS.md. Exercises in LEARNING.md cover DFS versus BFS and timestamp-preserving edits. The release supports one owner and a bounded UTF-8 working-tree inventory.

### 3 · Source indexing and syntax

**Implemented slice.** The JVM publishes versioned Python, TypeScript and JavaScript source facts from bounded parser subprocesses. The explorer searches definitions and opens verified ranges. Python's AST supplies decorators, annotations and nesting. The pinned TypeScript compiler parses JavaScript, TypeScript and JSX-family files with the same syntax library already installed for the web build. PHP, Java and richer semantic analysis remain open for the expanded product.

**Study and verify.** Trace a selected function from AST through PostgreSQL to the verified preview. Compare a changed file with an unchanged refresh, and inspect discarded ranges after a syntax failure. Check that a failed symbol lookup can be retried with the same query. See the [learning exercises](LEARNING.md).


### 4 · Architecture explorer

**Implemented slice.** The file dependency view links incoming and outgoing relative import evidence to verified source. Graph layouts, cycle grouping and broader relationships remain open.

**Concepts and design.** Directed graphs, adjacency lists, strongly connected components and layout cost. NetworkX handles tested graph algorithms, React Flow supports interactive node navigation, and Monaco opens read-only source ranges.

**Build and read.** Resolve bounded local imports, retain unresolved edges and render a filtered graph with a source viewer. Trace one edge from import statement to target file.

**Verify and practice.** Test cycles, missing modules, stable node IDs, keyboard navigation and workspace-restricted source reads. Manually follow a cycle and explain why topological sorting fails. Cap graph size and document unsupported dynamic resolution.

### 5 · Git and GitHub integration

**Concepts and design.** Refs versus immutable commit IDs, pagination, rate limits, path-safe archive reading and revision provenance. Use a read-only connector with explicit permissions and local secret storage.

**Build and read.** Import a permitted GitHub snapshot at a pinned revision, show file history and change frequency. Trace repository permission checks, filtering and provenance before persistence.

**Verify and practice.** Test revoked access, retries, archive traversal, secret exclusions, bounded downloads and commits without file changes using fixture responses. Manually compare two revisions of a small public repository. Explain how a renamed file affects churn. No writes, hooks or checkout-side execution.

### 6 · Semantic code search · implementation in progress

**Implemented slice.** PostgreSQL stores stemmed terms for overlapping line ranges. The assistant now has local Ollama embeddings, a repository-scoped JSONB vector table, exact cosine search and reciprocal-rank fusion with lexical candidates. The UI can index bounded batches. This is not yet a relevance-verified release: no labeled query set or measured retrieval metric exists.

**Concepts and design.** Lexical scoring, chunk boundaries, vector similarity and retrieval recall. The local model is Ollama `qwen3-embedding:0.6b` (639 MB in the local installation); exact cosine avoids a new database extension. Confirm model licensing and measure runtime cost before making a distribution claim.

**Build and read.** Index filtered chunks with line spans and bounded embedding batches. Search within the authorized repository and current file hash. Trace one query from candidate selection through fusion to a citation.

**Verify and practice.** Test repository isolation, repeatable chunking, stale-hash exclusion and incremental re-embedding. Build a labeled corpus, compare lexical and hybrid rankings, measure latency and RAM, and keep lexical search available when no vectors are indexed.

### 7 · Grounded code assistant

**Concepts and design.** Retrieval-augmented generation, evidence budgets, trust boundaries, citation validation and abstention. Define a provider interface with a deterministic offline extractive path. Keep paid services optional.

**Build and read.** Implement chat over authorized search results, quoted evidence blocks, validated snapshot/line citations and explicit outbound controls. Trace evidence from retrieval to a clickable source reference.

**Verify and practice.** Test instruction-like source comments, secret canaries, fabricated citations, empty evidence and disabled providers. Manually ask an unanswerable question. Explain which controls operate outside the model. Document offline answer limitations.

### 8 · Quality, security and debt

**Implemented slice.** Code Quality measures function length and parameter count. Improvements stores user-authored tasks with status and priority. Defensive source analysis, automatic finding conversion and additional metrics remain open.

**Concepts and design.** Explainable static rules, precision, false positives, severity and stable finding identities. Start with narrow defensive rules over syntax already indexed.

**Build and read.** Show complexity and maintainability issues, defensive security findings, evidence spans, triage state and debt trends. Trace a rule match through deduplication and status history.

**Verify and practice.** Test positive and negative fixtures, suppressed findings, repeat analysis and ownership enforcement. Manually review a false positive and refine the rule. Explain the rule's blind spots. Findings are advisory, with no automatic source edits.

### 9 · Documentation and evaluation

**Implemented slice.** Documentation generates an editable Markdown overview from catalog data and technology evidence. API and schema guides and the evaluation lab remain open.

**Concepts and design.** Evidence-backed summaries, retrieval recall at k, citation correctness, reproducible sampling and evaluation drift.

**Build and read.** Generate a private documentation draft from the indexed snapshot. Add an evaluation lab for labeled questions, expected paths and answer quality across provider or retrieval settings. Trace one score to the exact fixture and evidence.

**Verify and practice.** Test deterministic scoring, missing references, empty labels and redaction. Export a reviewed report to a user-selected destination outside the analyzed tree. Manually label a small question set and explain one score change. A small corpus limits generalization.

### 10 · Jobs, observability and release

**Concepts and design.** Job leases, idempotence, bounded concurrency, structured logs, latency distributions and resource budgets. Start with a PostgreSQL-backed worker. Evaluate FastAPI, RabbitMQ, Redis, Compose and optional Prometheus/Grafana separately against measured needs.

**Build and read.** Ship resumable indexing, job progress, cancellation, resource measurements and a release walkthrough. Trace a job through retry, recovery and completion. Add queueing or caching infrastructure only if measurements justify it.

**Verify and practice.** Interrupt a worker, retry identical jobs, test isolation under concurrent requests and run the full install on Windows with CPU only. Manually compare peak RAM and latency against milestone six. Explain the bottleneck and record deferred work. Document practical limits by repository size and supported language.
