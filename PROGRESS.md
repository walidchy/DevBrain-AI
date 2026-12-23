# Project progress

## New design, Orbit Ledger sample and assistant checks · December 23, 2026

The homepage and the workspace share one design: a map of every indexed file, traces between a file and its imports, highlighted source beside its outline, measured quality findings and a task board. [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) describes the tokens and the rules. `samples/orbit-ledger` replaces the generated sample with a small telemetry project whose own tests pass, and the homepage demo is recorded from a scan of it.

GitHub Actions ran the Spring Boot API, PostgreSQL and the production build. It passed 28 browser tests, among them the demo comparison with a fresh scan, 11 views of the sample at four widths in both themes with axe, and the complete import, refresh and removal journey. Maven, Python and TypeScript parser tests passed in the same run.

`assistant.yml` asked `qwen2.5-coder:1.5b` two questions about the sample. The first prompt gave an example sentence, and the model copied it. The prompt now names only the marker. In the next run one answer cited all six retrieved passages and the other cited none, so the interface marked it unverified. The last citation of the first answer points to a document that does not contain its claim. Citations show where the model looked and still need a reader.

The pictures in `docs/screenshots` show this sample. Maven Central was not reachable from the machine that took them, so a small stand-in served the scan of the project's own analyzers. The recorded CI answer fills the assistant view. CI compares the same figures with Spring Boot on every push.

## Symbol search recovery · December 12, 2026

Explorer preserves the symbol query after a failed lookup. **Retry symbol search** repeats the request and returns focus to the search field.

The Next.js production build and TypeScript check passed. The Orbit Ledger browser fixture simulated one failed lookup, retried it from the keyboard, and opened the resulting symbol in desktop Chrome and phone emulation. The Symbols panel fit at eight widths in both color schemes and passed four axe checks. The browser fixture used mocked symbol responses.

## Source search continuity · December 12, 2026

Opening a search result in Explorer now preserves the query, filters, and results. Returning to Search restores focus to the result when its file version is still current. Failed requests offer a retry, and the phone layout gives each search field its own row.

The Next.js production build and TypeScript check passed. The 20 existing Playwright cases passed with Spring and PostgreSQL running locally. The new search regression passed in desktop Chrome and phone emulation, with 16 viewport/theme combinations and four axe checks. Maven passed 23 tests, and the Python and TypeScript parser suites passed eight and three tests respectively.

## Repository and portfolio documentation · December 11, 2026

The README now shows a 1440 × 900 production workspace capture from the disposable Orbit Ledger repository. Local Ollama embedded four chunks and answered a question about `report.ts`. The model omitted a citation marker. DevBrain kept the answer marked unverified and the retrieved file range opened in Explorer.

Verification for the documentation release included 23 JUnit tests, eight Python tests, three Node parser tests, the Next.js production build and TypeScript check, and all 20 desktop/mobile Playwright cases. The Windows launcher provisioned all seven migrations in a fresh checkout and served the workspace, API and database on loopback. The test checkout's browser sign-in completed successfully.

## Local release setup · December 11, 2026

`Setup-DevBrainAI.bat` checks the Windows tools, runs the backend verification, installs pinned web dependencies and builds the production app. A fresh checkout in a path containing spaces completed setup, including 23 JUnit tests. The setup command also refused to rebuild the active workspace checkout while its launcher held the lock.

The fresh checkout provisioned its own PostgreSQL cluster. The web, API and database listeners were observed on IPv4 loopback, and a browser unlocked the empty workspace through the private launcher link. On the busy Windows host, first import and rescan could take longer than five seconds. The regression test now captures the created repository ID from its server response and waits separately for navigation and scan completion.

Ctrl+K now focuses the search field, including when the mobile drawer hands off to the repository selector. Escape returns focus to the opener. Closing the account dialog clears its unsent access-key draft. A successful import opens its repository through app navigation. The production build, typecheck and all 20 desktop/mobile Playwright cases passed, along with 16 command-palette layout checks and four axe checks across light and dark modes.

The Windows sample command creates a disposable Orbit Ledger checkout. Edge imported it through the workspace, opened the Python definition and TypeScript dependency evidence, and confirmed that catalog removal preserved the source file. The sample guide passed 16 layout checks and four axe checks across both themes.

## Workspace navigation repair · December 11, 2026

The current launcher serves the workspace on port 3200. Older `#repositories` and `#health` bookmarks now open their dedicated pages. The breadcrumb and sidebar selection follow the route. Keyboard navigation works from the command palette and the phone drawer, including browser Back. The production build and typecheck passed. Edge covered 32 layout combinations and eight axe checks for the two destinations in both themes.

The Linux mobile journey exposed an import timing issue. A dialog briefly opened on the Overview before the Repositories route replaced it, which could clear the name entered during the transition. The dedicated page now owns the dialog, and the integration test verifies the registered name and keyboard focus on the folder input. All 20 Playwright cases passed in Edge desktop and mobile emulation with the live stack. The import dialog also passed four axe checks across both themes and device profiles.

## Assistant database and evidence fallback repair · December 11, 2026

The assistant now returns a clear insufficient-evidence response for queries that have no matching passage. Integration testing found that the old fallback queried a nonexistent language column on the symbol view. The replacement joins the current indexed file for its language and checks both literal path and symbol names. A response with no evidence records the exchange in PostgreSQL and identifies its provider as `none`.

All seven catalog migrations ran successfully against a fresh disposable PostgreSQL 18 cluster. The full-stack fixture checks the assistant's knowledge counts and retrieval fallback against real PostgreSQL. GitHub Actions applies the numbered migrations in order for this journey.

## Assistant controls and local browser verification · December 11, 2026

A failed send now leaves its draft in the composer for retry. Conversation controls pause during sends and deletions. The deletion confirmation focuses **Keep conversation**, and Escape restores focus to the trigger. The knowledge action shows when the existing index is up to date.

In a live Edge journey using a disposable Python repository, Ollama embedded its one chunk in about 1.0 s and `qwen2.5-coder:1.5b` generated an answer in about 20.5 s including retrieval. The answer mentioned the correct fixture offset and supplied zero citation markers. The browser labeled the answer unverified and opened the retrieved evidence at line 1. The journey reopened and deleted the saved conversation and removed the fixture registration. This was one smoke run with a single expected definition.

## Local model capability verification · December 11, 2026

The model selector now checks Ollama's completion capability. In the local browser, only the chat model was offered, and Spring rejected a direct request to use the embedding model for chat. A second disposable-fixture run indexed one chunk in 2.9 s, generated a response in 9.9 s and opened the single model-supplied citation at the expected source line. The previous run on the same fixture omitted citation markers. All 23 JUnit cases passed, including rejection of non-loopback provider origins and cloud model metadata.

## Local AI assistant verification · December 8, 2026

Ollama 0.40.21 was installed locally and `qwen2.5-coder:1.5b` was downloaded once as a 986 MB Q4_K_M GGUF model. `/api/tags` and `/api/chat` both returned real responses. Windows port 3100 was reserved by the OS; the launcher, frontend and browser checks now use loopback port 3200. The web health endpoint returned `live=true, ready=true`, and Spring readiness returned `UP`.

A live Sentinel AI repository question (`How does Sentinel AI generate synthetic datasets?`) returned a generated answer with source evidence from authorized `README.md` ranges 29–60 and 1–32. The model omitted citation markers, so the earlier fallback that added one was removed; uncited answers are labeled unverified. This is an inference and citation-integrity checkpoint, not an accuracy result. At that checkpoint, embeddings and hybrid/vector retrieval were still outstanding.

## Hybrid retrieval checkpoint · December 10, 2026

The assistant now indexes bounded source chunks with local Ollama `qwen3-embedding:0.6b` embeddings, stores repository/file/hash-scoped vectors in PostgreSQL JSONB, ranks them with exact cosine similarity, and fuses semantic and lexical rankings with reciprocal-rank fusion. Indexing and querying remain mediated by the authorized repository API; source trees stay read-only, and bounded evidence is sent only to the local Ollama runtime, not a remote provider.

A real local hybrid query retrieved both keyword and semantic evidence. The model returned no citation marker, so the UI correctly labeled its answer unverified rather than inventing a citation. This confirms the local retrieval path, not relevance or answer quality. There is still no labeled query corpus or measured Recall@k/MRR, and latency and peak memory for a large embedding index have not been measured.

The recent backend retrieval suite passed six tests, including finite-value cosine behavior at extreme magnitudes, zero vectors, dimension mismatch, and citation filtering. The earlier hybrid retrieval increment also passed the backend package/tests, frontend typecheck/build, and a Playwright run with 10 passed and 4 skipped. These checks do not replace the missing relevance evaluation.

## Source intelligence and workspace repair · December 6, 2026

The workbench now accepts a local path from the repository selector's import action. The launcher opens the browser grant, and Spring issues a separate revocable eight-hour session. The repository explorer reads persisted Python and JS/TS syntax facts and links dependencies to their declarations. The [implementation matrix](docs/status.md) tracks the expanded release.

| Repository | Parsed / supported | Symbols | Imports | Unsupported | Limit skips | Syntax errors | First / unchanged analysis | Peak combined JVM and parser RSS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| LifeOS | 44 / 44 | 239 | 806 | 123 | 0 | 0 | 29.328 s / 0.045 s | 305.9 MiB |
| AutoSphere | 44 / 44 | 225 | 687 | 134 | 0 | 0 | 24.890 s / 0.084 s | 308.8 MiB |
| Sentinel AI | 34 / 40 | 200 | 482 | 17 | 6 | 0 | 15.012 s / 1.352 s | 282.4 MiB |

The analysis interval begins after file scanning and includes per-file parser startup, database progress writes and publication. RSS was sampled approximately every 90 ms during the first run. The largest observed parser RSS was 86.0 MiB. After a fresh restart, the listener processes used 189.5 MiB RSS for Spring, 116.8 MiB for Next.js and 26.9 MiB for the PostgreSQL parent. These are per-process readings. The local PostgreSQL cluster contained 75,191,291 logical file bytes, including the database and write-ahead logs. The unchanged runs reused 44, 44 and 34 successful documents respectively. Sentinel AI contributed 83 symbols from 17 Python files. Direct checks compared parser hashes, preview hashes and source line limits for Python and TypeScript and for a JavaScript declaration in LifeOS. Indexed projects were read through DevBrain. Source paths and code from those projects are excluded from shared screenshots.

**Limits.** The first parser contract caps files at 64 KiB. Python also has a 2,048-token limit. JSX component classification is heuristic. PHP and Java are indexed as files and await parser support. Import resolution covers relative Python and JS/TS imports, with ambiguous and unresolved results visible. The dependency UI displays a bounded file neighborhood.

### Retrieval and engineering views

Ten of eleven keyword queries returned matches across LifeOS, AutoSphere and Sentinel AI. Examples included authentication, reservation, payment, Joblib and PostgreSQL. The LifeOS query `axios` returned zero matches. All 30 sampled search citations matched the current authorized file hash and inclusive line bounds. Observed local API round trips ranged from 10.3 to 74.7 ms. This was a citation integrity and latency check, with no hand-labeled relevance set.

The two syntax-based quality rules found 11 review candidates in LifeOS, 14 in AutoSphere and 9 in Sentinel AI. All matched the 60-line function limit. No function exceeded the parameter-count threshold in those published analysis documents. These findings identify items for review. The product has no defensive source finding engine yet.

The workspace also supports editable Markdown overview export and repository-scoped improvement tasks. A disposable task, symbol and text query survived a batch-launcher restart. The temporary registration was removed afterwards and the fixture file remained on disk. See [SECURITY.md](docs/security.md), [TESTING.md](docs/development.md) and the [implementation matrix](docs/status.md) for the verification boundaries.

### Verification

Windows production builds and TypeScript checks passed. The local suite passed 15 JUnit cases, 8 Python analyzer cases, 3 TypeScript analyzer cases and 14 Playwright cases across Edge desktop and mobile emulation. The focused symbol check covered 16 viewport/theme combinations and four axe runs. The disposable browser fixture verified source text remains inert, stale citations are withheld, parser failures remove current facts, corrected files recover, task edits persist, and catalog removal leaves the working tree intact. The dependency review opened a verified resolved declaration in all three authorized catalogs. npm audit returned zero known vulnerabilities at the time of verification.

The historical Orbit Ledger captures show symbol ranges in both themes on desktop and mobile, plus dependency, search and quality evidence. [Browse the archived screenshots](https://github.com/walidchy/DevBrain-AI/tree/5ac444904898d45ce69244bb8b962920696916be/docs/screenshots).

## Earlier release status · December 6, 2026

Two of the ten six-day learning milestones are complete, along with the product design checkpoint. This corresponds to the deliverables planned through day 12. The next user-facing acceptance case is to select a Python definition and open its verified source lines.

| Area | Evidence from the status check |
| --- | --- |
| Running application | The loopback web health endpoint returned `live=true` and `ready=true`. The authenticated catalog reported Completed for all three repositories. |
| Indexed workload | LifeOS, AutoSphere and Sentinel AI together contain 402 eligible files and 35,559 source lines in their published indexes. These figures describe the last successful scans. |
| Released baseline | GitHub `main` and the clean checkout matched `846ba96`. The Linux workflow passed backend verification, the web build and the full-stack browser suite. [Workflow run](https://github.com/walidchy/DevBrain-AI/actions/runs/47649151577) |
| Current use | A developer can import a local Git tree, inspect manifests and history, open verified file contents and compare rescans. The release supports one local owner. |
| Milestone 3 in progress | The first development increment extracts Python definitions and imports from standalone inputs. Connecting it to authorized indexed files, persisting spans, adding TypeScript coverage and opening a symbol in the workspace remain outstanding. |
| Later milestones | Milestone 4 uses source spans for dependency navigation. Semantic search and the cited assistant follow in milestones 6 and 7. |

**New verification.** Seven Python CLI tests passed on Windows with Python 3.13.2 under unittest and Pytest. A valid string literal that triggers a parser warning also verified that the CLI keeps source-bearing diagnostics off stderr. They exercised nested and async definitions, relative imports and aliases, CRLF and Unicode, stable output, byte and token limits, safe parse failures and inert input. A separate PowerShell smoke check returned `health` as a function on line 1. No project rescan was needed for this report. The published indexes and functioning dashboard remain the milestone 2 baseline.

## Milestone 1 · Workbench foundation

Verified on Windows 11 on 2026-12-05. The local release contains a Next.js landing page, selectable runtime diagram, persisted light/dark theme, dashboard shell, roadmap view, Spring health API, and a native PostgreSQL cluster. The full 60-day plan is in [ROADMAP.md](ROADMAP.md).

| Check | Observed result |
| --- | --- |
| Maven wrapper verify | Java 21 target built on JDK 25. Three JUnit HTTP tests passed: live during database loss, readiness 503, environment endpoint unavailable |
| Frontend build | Clean `npm ci`, optimized Next.js build and standalone TypeScript check passed on Node 26.13.1 |
| Browser journeys | Six Playwright cases passed in Microsoft Edge across desktop and mobile emulation, including the real dashboard → Next.js → Spring → PostgreSQL path |
| Initial launch | The batch entry point initialized a dedicated PostgreSQL 18.3 cluster, created the application login, waited for readiness and served the UI |
| Credential storage | State-directory ACL showed only the current user with full control. The initial password file was removed after setup. Persistent credentials use Windows DPAPI |
| Network binding | The web, API and database listeners were each observed on IPv4 loopback |
| Database outage | Stopped the project cluster. Spring liveness returned 200. The web health response returned 503 with `live=true` and `ready=false` |
| Recovery | Restarted the same cluster. The next web health response returned 200 with both flags true |
| Competing launch | A second launcher for the same checkout exited while the original stack continued serving |
| Restart and shutdown | Relaunched against existing state and reran the live browser suite. The stop command released ports 3200, 8180 and 55432 |
| Interface review | Inspected the rendered desktop landing page. Browser tests also checked mobile overflow, interactive labels, navigation and saved theme behavior |

**A Windows-specific lesson.** Oracle's PATH entry can launch a separate JVM. An initial shutdown check found port 8180 still occupied after its parent had exited. The launcher now resolves the actual Java runtime executable before starting Spring. The repeated shutdown check found all three ports free.

**Scope.** This is a single-user, loopback development release. The platform diagram is authored from the current runtime. Database credentials and health checks work, and the repository inventory is empty. Workspace authorization, repository import, analysis, search and AI are future milestones. Mobile coverage uses browser emulation. The GitHub Actions workflow is checked in for a future remote run. Verification recorded here was performed locally.

**Study and practice.** Follow the Refresh request in [LEARNING.md](LEARNING.md), complete the outage prediction exercise, then compare the current runtime with the planned workspace data model in [ARCHITECTURE.md](ARCHITECTURE.md).

**Git checkpoint.** The milestone commit is titled `feat: establish verified DevBrain AI workbench foundation`. The commit is `29ce45d`.
## Milestone 2 · Local repository intelligence

Verified the authorized working trees on the Windows laptop on December 5. Counts are for eligible, non-sensitive text after exclusions. Queue-to-completion times include polling for a worker. Source lines exclude documentation and structured configuration; the index also records total text lines.

| Repository | Branch and HEAD | Files | Source / text lines | Indexed bytes | First scan / unchanged refresh |
| --- | --- | ---: | ---: | ---: | ---: |
| LifeOS | main · 017f8eccf7 | 167 | 12,749 / 13,569 | 818,129 | 2.15 s / 1.39 s |
| AutoSphere | main · b8f2d550e6 | 178 | 14,408 / 15,037 | 906,788 | 0.66 s / 0.81 s |
| Sentinel AI | main · 7b5263baee | 57 | 8,402 / 9,109 | 477,846 | 1.13 s / 1.17 s |

LifeOS and AutoSphere declared Laravel and React. Both exposed GitHub Actions workflow paths. LifeOS had Docker configuration. Sentinel AI supplied FastAPI and React evidence. PostgreSQL-related signatures indicate dependency or configuration evidence; they do not prove a running database. All three returned eight recent first-parent commits. Branch and HEAD matched read-only Git queries. One file from each repository matched its catalog SHA-256 and its authorized preview. Full inventories contained zero paths in the excluded runtime, dataset, dependency or Git directories and zero Joblib artifacts. No project code, install script or build was run.

**Verification.** Ten JUnit cases and eight desktop/mobile Playwright cases passed. Cases include traversal, nested ignores, Windows junctions, size budgets, equal-size and equal-mtime edits, duplicate roots, scoped read-only previews, archive/restore, failed-scan recovery and removal with the fixture source still present. The Next.js production build, TypeScript check, launcher restart and versioned SQL migrations passed. Screenshots in `docs/screenshots` show a disposable Orbit Ledger fixture.

**Limitations.** Single owner and one local worker. Standalone SHA-1 worktrees on a fixed local disk are supported. Linked worktrees, external Git object stores, large or delta-compressed Git commit records, non-UTF-8 source and unrecognized file types have limited or no coverage. Up to eight first-parent commits and thirty recent scan records are shown. No full source snapshots are stored. Secret matching is conservative and cannot recognize every possible credential. A refresh still reads eligible bytes to verify hashes. See [the learning exercises](LEARNING.md) and [the API contract](ARCHITECTURE.md).

**Git checkpoint.** `6eba509` records the verified repository-intelligence milestone.

## Product design checkpoint · December 6, 2026

The public homepage now demonstrates a real fixture scan. The private workspace shares a collapsible rail, command palette, compact repository table, indexing activity and runtime health. Repository tabs preserve that context through overview, explorer, scan history and settings. The design checkpoint followed the existing repository implementation and used those working surfaces for its browser review.

| Check | Observed result |
| --- | --- |
| Production build and types | Next.js optimized build and standalone TypeScript check passed |
| API and browser tests | 10 JUnit cases, 14 desktop/mobile Playwright cases passed against the local stack |
| Responsive layout | 11 surfaces × 8 widths × 2 themes, zero page-level overflows |
| Accessibility | 44 axe runs with zero flagged violations after fixing keyboard-scrolling and semantic-label issues. Keyboard walkthrough included modal focus restoration and account lock |
| Dependencies and security | npm audit returned zero known vulnerabilities. Browser tests verified cross-origin rejection, cookie flags, authorization and text-only source rendering |
| Performance | Homepage JavaScript fell by 1,967 B. Locked workspace JavaScript grew by 3,955 B. Both made fewer requests. Sampled median load times increased by 24 ms and 45 ms, respectively |

Follow the [design checkpoint and measurements](https://github.com/walidchy/DevBrain-AI/blob/20ef1f8697d4a796041f26ecca0ad4f46e139025/docs/product-design.md) and the [keyboard-command exercise](LEARNING.md#product-design-checkpoint--trace-one-keyboard-command). Testing used Edge with emulated phone dimensions. Physical-device, assistive-technology and cross-browser reviews remain open. Dependency graphs, semantic retrieval and the code assistant remain planned.
