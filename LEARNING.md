# Learning journal

## Milestone one · Follow a health check

Start at the dashboard and follow a single click through all three processes. This exercise teaches the runtime boundaries you will use again for indexing and retrieval.

### 1. Read the dashboard as a contract

Open [the dashboard page](frontend/src/app/dashboard/page.tsx) and [HealthPanel.tsx](frontend/src/components/HealthPanel.tsx). In the first release the page rendered an empty collection. Milestone two replaces that shell with RepositoryLibrary. HealthPanel is a client component because it handles a button click, request state and browser-local time formatting.

On mount or **Refresh**, the panel calls `/api/health`. It reads the JSON even for HTTP 503 because the response carries useful partial availability. It distinguishes a failed request from a known unhealthy dependency. An abort controller cancels a previous request when a new refresh starts or the component unmounts. A stale request cannot overwrite the current loading state.

Try explaining the difference between “Unavailable” and “Unknown.” The first comes from a completed health check. The second means the browser could not read a valid health response.

### 2. Follow the request across the server boundary

Read [the Next.js route handler](frontend/src/app/api/health/route.ts). `GET` runs on the Next.js server. It checks two fixed Spring endpoints concurrently with `Promise.all`. Each fetch has a four-second upper bound, refuses redirects, disables caching and accepts only a successful response containing `status === "UP"`. A network exception becomes a false probe result.

| Condition | live | ready | Web route HTTP status |
| --- | --- | --- | --- |
| Spring and PostgreSQL available | true | true | 200 |
| Spring serving requests, database unreachable | true | false | 503 |
| Spring unreachable | false | false | 503 |

The web handler returns a small application-owned contract. The browser can inspect readiness without receiving database addresses, login errors or credentials. A later page can use the same contract without importing Spring-specific types. [Next.js route handlers](https://nextjs.org/docs/app/getting-started/route-handlers)

### 3. Find the backend behavior in configuration

Read [DevBrainApplication.java](backend/src/main/java/dev/devbrain/DevBrainApplication.java), then [application.properties](backend/src/main/resources/application.properties). The Java class starts Spring and discovers the configured components. JDBC and Actuator dependencies in [pom.xml](backend/pom.xml) supply the datasource and health indicators. Three settings express most of the probe behavior:

```properties
management.endpoint.health.group.liveness.include=livenessState
management.endpoint.health.group.readiness.include=readinessState,db
management.endpoint.health.show-details=never
```

Liveness asks whether the application is alive. Readiness asks whether it can serve work that requires its dependencies. If the database stops, repeatedly restarting a healthy Java process would waste resources. The pool allows at most three connections, and a caller waits at most 2.5 seconds to acquire one. The four-second web timeout leaves time for that check and its response. [Spring Boot Actuator endpoints](https://docs.spring.io/spring-boot/reference/actuator/endpoints.html)

### 4. Separate the cluster, database and login

Read [bootstrap.sql](scripts/database/bootstrap.sql) and [the launcher](scripts/Start-DevBrainAI.ps1). A cluster is one PostgreSQL server's data directory. It can contain multiple databases. A login role authenticates a connection, and SQL grants determine what it can do afterward.

The launcher hashes the checkout path to pick a local state directory. A named mutex prevents two launchers for the same checkout from racing. It checks ports, protects the state directory, initializes the cluster with SCRAM authentication and provisions `devbrain_app`. SQL checks the catalog before creating the role or database, so another launch can use the same state. The runtime login can connect without a superuser privilege. Milestone two adds schema usage and catalog table privileges during provisioning.

Inspect how the bootstrap script uses `format('%L', ...)` inside the role creation statement. In the actual file, `%L` sits in a full SQL statement and quotes the password as a literal. The password comes from a short-lived environment variable and is absent from the command line. A temporary ACL-protected file supplies the initial administrator password to PostgreSQL 18's initdb. [PostgreSQL 18 initdb](https://www.postgresql.org/docs/18/app-initdb.html)

### 5. Understand the visual system

Read [tokens.css](frontend/src/app/styles/tokens.css), [base.css](frontend/src/app/styles/base.css), [StackFigure.tsx](frontend/src/components/StackFigure.tsx) and [ThemeToggle.tsx](frontend/src/components/ThemeToggle.tsx). CSS custom properties name the roles of colors such as ink, panel, edge and accent. Reassigning tokens switches the entire theme. System preference supplies a default, while the explicit user choice persists locally. Keyboard focus, text status labels and reduced-motion handling are part of the base styles.

The topology is an authored diagram of the workbench itself. Its three layer definitions drive both the drawing and the selector buttons. Clicking a layer changes the highlighted outline, pressed state and caption together. Repository graphs will draw from indexed dependency records later.

### 6. Read the evidence

[HealthContractTest.java](backend/src/test/java/dev/devbrain/HealthContractTest.java) starts Spring on a random port with an unavailable JDBC destination. It uses real HTTP requests to assert exact response status, sanitized body and absence of the environment endpoint. A mock controller would miss a configuration error such as including the database in liveness.

[workbench.spec.ts](frontend/tests/workbench.spec.ts) covers navigation, diagram selection, theme persistence, dashboard recovery and an optional real-stack check. A controlled 503 makes the failure scenario repeatable. The live test checks that the actual runtime configuration and PostgreSQL work together. The two test modes answer different engineering questions.

## Exercises

1. Before opening the code, draw the path of a Refresh request. Mark where the database password is needed and where it would be a leak. Check your drawing against ARCHITECTURE.md.
2. Sketch the dashboard for each row of the health table. Then run the automated outage test and compare its two response assertions with your prediction.
3. In a local learning branch, rewrite the Storage caption. Run the browser tests and explain which assertion constrains the public behavior. Restore the original caption when the exercise is complete.
4. Extend the browser fixture so the first request fails before any JSON arrives. Predict the labels and recovery path, then test your hypothesis.
5. Inspect the SQL grants. Write down which permission a future read-only repository listing would need once a table exists, and which process should own schema migration.

**Checkpoint.** Explain why this milestone has no domain entity, why the database probe still matters, and how you would prevent workspace A from reading workspace B when the first source file arrives.
## Milestone two · From a directory to a trustworthy file preview

Start with an authorized disposable Git repository containing `src/telemetry.ts`, `tests/telemetry.test.ts` and `README.md`. The browser tests build this fixture from scratch. Follow one file through the following stages.

| Concept | What it means and why it matters here | Actual implementation | Exercise |
| --- | --- | --- | --- |
| Filesystem traversal | Enumerating entries under a root produces the inventory. Descending into an excluded dependency tree would waste time and extend read access. | `RepositoryScanner.Walk.directory` reads one directory, loads its ignore rules, classifies each direct entry, and prunes excluded subtrees before descent. | Add a fixture-only `node_modules/a.ts` and compare the inventory before and after. |
| Recursion | A function solves a smaller instance of the same problem. Every child directory needs the same scanner policy. | The recursive call receives a child handle, a longer relative prefix, inherited rules and a depth increment. A try-with-resources block closes the child when it returns. | Trace the open handles for `src/lib/a.ts`. Predict when the handle for `lib` closes. |
| Trees | A directory has children and one path from the root. A database row stores that path efficiently, while the UI needs a nested shape. | `SourceExplorer.build` splits paths and inserts each directory in a Map. Files sharing `src/` share one UI node. | Draw the tree for `src/a.ts`, `src/ui/b.ts` and `tests/a.ts`. Count directory nodes. |
| Depth-first search (DFS) | Walking one subtree to completion keeps only its active ancestor chain open. | `Walk.directory` descends immediately. File order within each directory depends on the filesystem. SQL sorts paths for display. | Predict the visit order for a fixture where the enumeration returns `src` before `tests`. |
| Breadth-first search (BFS) | Visit sibling directories before their children. Memory use depends on how wide a level becomes. | The explorer’s `nextLevel` starts with the root directories. If all are open, it builds the next level from their children. **Expand level** opens the first level with closed directories. The disk scanner uses DFS. | Compare the largest frontier with maximum DFS depth in a tree containing 100 sibling directories. |
| Java file handling | A path is a name. An opened handle anchors operations on a specific filesystem object. | `SafeDirectory` uses NIO directory streams, NOFOLLOW_LINKS and bounded channel reads. Windows pins ancestor directories and checks reparse flags using JNA. | Run the junction fixture in ScannerTest. Draw the authorized root, the link entry and its external target. |
| Secure path validation | A string prefix cannot establish that a file belongs to a repository. The path may traverse, link or change between checks. | Registration checks an absolute local path. Preview accepts a file UUID, looks up its repository-scoped path, traverses guarded components, reloads ignore rules and compares the hash. | Add an ignore rule after indexing. Try the existing preview ID and explain the conflict response. |
| Git internals | HEAD contains a commit ID or points to a ref. A ref can be loose or packed. Commit objects contain parents and a subject. | `GitFacts.inspect` resolves HEAD and reads up to eight first-parent commits. `offset` binary-searches a v2 pack index when a loose object is absent. Displayed remote information omits userinfo and query strings. | Compare the displayed hash with `git rev-parse HEAD` on your fixture. Make an uncommitted edit and predict which facts will change. |
| Hashing | SHA-256 gives a fixed-size fingerprint of raw bytes. Equal file sizes and timestamps cannot prove equal contents. | `SourcePolicy.hash` fingerprints each eligible file. ScannerTest changes a character and restores the original modification time. | Change `1` to `2` without increasing file length. Compare the two digests and the scan summary. |
| Incremental indexing | Reuse previous derived results when bytes match. Retire rows for paths absent from the next successfully published scan. | `RepositoryScanner` rechecks text safety and reuses line counts and evidence on hash matches. `ScanWorker.publish` computes added, modified, deleted and unchanged counts and writes changed metadata in batches. | Rename one file. Predict how path-based identity counts the change, then refresh. |
| REST resource design | Verbs act on scoped resource identifiers. An asynchronous scan has a lifetime separate from its request. | `RepositoryApi` returns 201 for registration, 202 for a queued scan, 409 for duplicates or stale previews, and 204 for successful removal. The status endpoint returns the worker’s observed progress. | Trace the HTTP requests in the browser Network panel between clicking Refresh index and seeing Completed. |
| PostgreSQL relationships | Foreign keys define ownership and cascading cleanup. A transaction makes related changes visible together. | The numbered migrations define the repository parent and scan, file, technology, statistics and Git children. A partial unique index permits one active scan per repository. Publication updates the terminal state in the same transaction as the index. | Predict which rows survive a failed refresh and which disappear after catalog removal. Verify with the disposable test. |
| React directory components | Recursive components render nested structure. Selected file and expanded paths are independent UI state. | `SourceExplorer.Branch` draws folders recursively. Search and language filters rebuild the visible tree. Opening a file fetches content by ID. React escapes each highlighted text token. | Filter to TypeScript, search for `telemetry.ts`, then clear both controls and follow the selected file in the tree. |

### Reason about cost

Let **N** be visited directory entries, **B** the bytes of candidate text read, **F** indexed files, and **D** the maximum traversed depth. With a bounded, fixed rule set and bounded path lengths, enumeration is O(N) and hashing, decoding and line counting are O(B). Ignore checks add the cost of evaluating applicable patterns at each entry, which grows with nested rules. Pack index reads and bounded commit decoding add Git-specific I/O. Sorting the returned paths for the tree can cost O(F log F).

DFS keeps O(D) active directory handles. The scanner also holds O(F) file records, detection evidence and relative paths for both generations, plus one bounded file buffer. The 256 MiB JVM heap and file, byte, depth and entry budgets constrain this work. An unchanged refresh still reads bytes to detect timestamp-preserving edits. It saves manifest parsing, line counting and most file-row writes.

### Source reading order

1. [RepositoryApi.java](backend/src/main/java/dev/devbrain/repository/RepositoryApi.java) and [Catalog.java](backend/src/main/java/dev/devbrain/repository/Catalog.java) define ownership checks, registration and queueing.
2. [SafeDirectory.java](backend/src/main/java/dev/devbrain/repository/SafeDirectory.java), [SourcePolicy.java](backend/src/main/java/dev/devbrain/repository/SourcePolicy.java) and [RepositoryScanner.java](backend/src/main/java/dev/devbrain/repository/RepositoryScanner.java) define what may be read.
3. [Technology.java](backend/src/main/java/dev/devbrain/repository/Technology.java) and [GitFacts.java](backend/src/main/java/dev/devbrain/repository/GitFacts.java) turn bounded evidence into facts.
4. [ScanWorker.java](backend/src/main/java/dev/devbrain/repository/ScanWorker.java) publishes a complete generation. [SourceExplorer.tsx](frontend/src/components/SourceExplorer.tsx) opens the verified bytes.
5. [ScannerTest.java](backend/src/test/java/dev/devbrain/repository/ScannerTest.java) and [repository.spec.ts](frontend/tests/repository.spec.ts) demonstrate safe failure and recovery.

Further reading covers Git ignore precedence, repository layout and handle-relative directory operations. [Git ignore rules](https://git-scm.com/docs/gitignore) · [Git repository layout](https://git-scm.com/docs/gitrepository-layout) · [Java SecureDirectoryStream](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/SecureDirectoryStream.html)

## Product design checkpoint · Trace one keyboard command

1. Read the dashboard [layout](frontend/src/app/dashboard/layout.tsx) and [WorkspaceData](frontend/src/components/WorkspaceData.tsx). Follow the initial catalog request from a locked tab, then from an unlocked one. Identify which server response determines whether search may list repository names.
2. Open [WorkspaceShell](frontend/src/components/WorkspaceShell.tsx). Follow Ctrl+K from the key listener to a filtered list, then from the selected result to its route. Compare the row with the corresponding entry in [CatalogTable](frontend/src/components/CatalogTable.tsx). Both read the same collection.
3. Inspect [Dialog](frontend/src/components/Dialog.tsx). Find the element it remembers before opening. Open the palette from the search button, Tab through the results, then press Escape and check where focus returns.
4. Compare [tokens.css](frontend/src/app/styles/tokens.css) with the [browser tests](frontend/tests/design.spec.ts). Select the light theme, tab into the demo source and scroll with the keyboard. Repeat in dark mode. Find the focus token and the source region’s accessible name.

**Exercise.** Write down which parts of a locked workspace you expect to keep working when PostgreSQL is offline. Use the existing health and recovery tests to check each prediction. Explain why a public fixture demo can remain usable while the catalog is unavailable.

Open `/dashboard#repositories` in a fresh tab and compare the resulting URL, breadcrumb and sidebar label with a click on **Repositories**. Trace how the same pathname drives both labels in [WorkspaceShell.tsx](frontend/src/components/WorkspaceShell.tsx).

Trace **Import repository** from the Overview to the Repositories page. The workspace context carries the pending folder path through navigation. The destination owns the form fields, so the form mounts once and preserves the name you type.

Open workspace search with Ctrl+K and type without clicking. Inspect `document.activeElement` before opening, just after opening, and after Escape. Follow the shared dialog's two effects to see how initial focus differs from restoring the opener.

## Milestone 3 · How a definition gets its line range

Read [python_symbols.py](analyzer/python_symbols.py) alongside its [CLI tests](analyzer/tests/test_python_symbols.py). Look at the test containing `Café.read`. Its decorator is on line 2, the `async def` starts on line 3 and the body ends on line 6. Python's AST supplies the start and end. The walker carries the enclosing name down through child nodes to produce `Café.read.inner`. A relative import records its dots and alias so a future resolver can decide which module it refers to.

**Exercise.** Insert a blank line before the nested function in the fixture. Predict which start and end positions move and whether the digest changes. Then compare LF with CRLF for the same text. Both encodings produce the same logical line ranges, while SHA-256 identifies the exact bytes supplied to the parser.

## Follow syntax facts into the workspace

In [SymbolPanel](frontend/src/components/SymbolPanel.tsx), trace the effect cleanup that discards responses after a query changes. In the browser fixture, let the lookup fail once and observe how retrying sends the same query again.

| Concept | What DevBrain does | Exercise |
| --- | --- | --- |
| Lexical analysis and tokens | Python's tokenizer reads source into names, punctuation and structural tokens such as indentation. It caps the token count before parsing. | Compare a function written on one line with the same function written across an indented block. Count the tokenizer entries with Python's standard library. |
| Parser and AST | Python AST applies the Python grammar. The TypeScript compiler builds the tree for TS, JS, TSX and JSX. Both supply locations for grammar nodes. | Compare a multiline function declaration and a string containing the word function. Only the declaration adds a symbol. |
| Tree traversal and symbol tables | The analyzers carry parent ordinals and qualified names through nested definitions. Their persisted index supports repository-scoped name search. | Move an inner function into a class and compare its qualified name and parent ordinal. |
| Syntax and semantics | Import declarations describe the source. A local match based on inferred extensions is heuristic. React component candidates use a capitalized function name in a JSX-capable file. | Add two files that share a basename with different extensions and check the ambiguous dependency result. |
| Source locations and hashing | Start and end lines are inclusive. Java checks the parser digest against the published file, and the preview checks disk before highlighting. | Change a file without refreshing. Open the earlier symbol and observe the stale-file warning. |
| Incremental analysis and database relationships | Migration 003 adds a syntax run linked to the scan and an analysis document linked to each indexed file. Cache identity combines file ID, hash and parser contract. | Refresh an unchanged test repository and compare reused counts and elapsed time. |
| Inter-process communication and parser security | `SyntaxParser` streams source on stdin, bounds the result on stdout and closes a stalled process after its deadline. JSON validation checks bounds and parent ordinals. | Read the timeout test, then run the fixture containing a top-level statement that would write a file if executed. Check the fixture directory afterwards. |

Study [SyntaxParser.java](backend/src/main/java/dev/devbrain/repository/SyntaxParser.java), [SyntaxIndex.java](backend/src/main/java/dev/devbrain/repository/SyntaxIndex.java), [the syntax migration](scripts/database/migrations/003_syntax.sql) and [SourceExplorer.tsx](frontend/src/components/SourceExplorer.tsx). Parser API references are available in the [Python AST docs](https://docs.python.org/3.13/library/ast.html) and the [TypeScript Compiler API overview](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API).

## Search, inspection and engineering tasks

Compare the `completion` and `embedding` capabilities of the installed Ollama models. Follow `LocalOllama.supports` to see why chat presents only completion models and why the embedding request has a separate check. The JUnit fixture shows how the same capability filter handles a model with remote metadata.

Read [TextSearchIndex.java](backend/src/main/java/dev/devbrain/repository/TextSearchIndex.java) and [SearchApi.java](backend/src/main/java/dev/devbrain/repository/SearchApi.java). Full-text search normalizes words into lexemes. A GIN index maps lexemes back to chunks. Search ranks matches and returns file hashes and line ranges. The result reaches the same read-only source viewer used by a symbol.

Follow a result from [CodeSearch](frontend/src/components/CodeSearch.tsx) into Explorer and back. The workbench hides the mounted Search panel while Explorer is active. When Search becomes visible again, the result button can regain focus. Change a fixture file and refresh the index to see how the panel marks a retained result with an older hash.

**Exercise.** Put two search terms on either side of a 28-line boundary in a disposable file, refresh and query them together. Compare the results with terms placed farther apart. Explain how overlap helps and how a structural chunk could improve the boundary.

Read [QualityApi.java](backend/src/main/java/dev/devbrain/repository/QualityApi.java) and [ImprovementApi.java](backend/src/main/java/dev/devbrain/repository/ImprovementApi.java). Function length measures the distance between two source locations. A finding identifies a review candidate. An improvement task records an engineering decision with its own status and priority.

**Exercise.** Create a disposable seven-parameter function. Check the reported count, then create a task and document when a broader signature is justified. Change the signature, refresh and compare what happened to the computed finding and the persisted task.
