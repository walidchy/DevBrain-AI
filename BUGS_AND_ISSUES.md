# Bugs and Issues

## Confirmed

### BUG-001: Playwright suite cannot launch

- Severity: P1
- Status: Environment prerequisite missing
- Reproduction: run `npm run test:e2e`
- Actual: 14 tests failed before assertions because Chromium executable `chromium_headless_shell-1255` was absent.
- Root cause: browser binaries were not installed.
- Fix: install with `npx playwright install chromium`, then rerun desktop and mobile projects.

### BUG-002: Direct dashboard opening is locked

- Severity: P1
- Status: Confirmed and partially corrected
- Reproduction: open `http://127.0.0.1:3200/dashboard` without launcher private-link hash.
- Actual: repository data is unavailable and the locked unlock form is shown.
- Expected: clear sign-in/recovery state, not silent `401`.
- Root cause: launcher-only bearer/session design.
- Fix: retained private-link convenience and added unlock forms. Full password account login remains unimplemented.

### BUG-003: Hash-only Repositories and Health anchors were broken

- Severity: P1
- Status: Fixed in commit `94f10e6`
- Reproduction: previous `/dashboard#repositories` and `/dashboard#health` links.
- Actual: hash navigation did not provide dedicated routes.
- Expected: route-specific pages and browser refresh support.
- Root cause: navigation used in-page fragments for missing destinations.
- Fix: added `/dashboard/repositories` and `/dashboard/health`.

### BUG-004: Assistant has no external provider abstraction

- Severity: P1
- AI impact: private source could not be sent to optional providers because no provider abstraction exists, but the external-provider requirement is not met.
- Root cause: `AiApi` directly constructs Ollama HTTP calls.
- Fix: add provider interface/configuration with explicit consent and SSRF controls.

### BUG-005: Assistant is not streaming or cancellable

- Severity: P1
- Reproduction: ask a repository question.
- Actual: UI waits for `/api/chat` to finish and no cancel request exists.
- Root cause: Spring blocks on `HttpResponse` and Next forward proxies a JSON response.
- Fix: SSE/streaming transport and cancellation propagation.

### BUG-006: Citation fallback is backend-injected

- Severity: P1
- Reproduction: ask a question and inspect a model response that omits `[E#]`.
- Actual: the backend appends `[E1]` even if the model did not cite evidence.
- Root cause: fallback logic makes citation presence independent from model behavior.
- Fix: support explicit uncited answers or add server-rendered cited evidence separately without presenting it as model-generated citation.

### BUG-007: No embeddings or semantic search

- Severity: P1
- Reproduction: search for semantic concept synonyms.
- Actual: only PostgreSQL `tsquery` search is available.
- Root cause: no embedding model/index or vector table.
- Fix: add chunk embeddings, question embeddings and persistent similarity search.

### BUG-008: PHP and Java files are incomplete

- Severity: P1
- Actual: source files exist but symbol parsing is unsupported.
- Root cause: only Python and TypeScript/JavaScript parser paths exist.
- Fix: implement PHP/Java parser contracts and fixtures.

### BUG-009: Architecture graph is unimplemented

- Severity: P1
- Actual: dependency view shows file relationships as lists.
- Root cause: no graph layout or graph edge entity.
- Fix: add progressive interactive graph only after tested confirmed/inferred/unresolved edges exist.

### BUG-010: No static security analyzer

- Severity: P1
- Actual: no source security findings endpoint or persistence.
- Root cause: quality and improvement modules do not include security analysis.
- Fix: add conservative documented rules and advisory dependency checks.

### BUG-011: New AI migration and conversation UI have incomplete lifecycle

- Severity: P1
- Actual: backend supports conversation create/list/delete/rename, but UI does not expose rename and persistence is repository-only.
- Root cause: frontend assistant only implements new/list/delete and message send.
- Fix: add rename control, title edit, pagination and message recovery.

### BUG-012: Repository view initial state can appear stale

- Severity: P2
- Reproduction: open a repository immediately after navigation.
- Actual: first render may show “Awaiting a completed index” while the database has completed data.
- Root cause: repository data and statistics load in separate asynchronous steps.
- Fix: show scan state and a dedicated loading skeleton until all repository facts finish.

### BUG-013: `RepositoryLibrary` unlock form has duplicate key entry surfaces

- Severity: P2
- Actual: key entry exists on repository page and account dialog.
- Root cause: two UI paths represent the same session operation.
- Fix: centralize unlock dialog/control with shared state.

### BUG-014: Python package is missing

- Severity: P2
- Reproduction: `python -m pytest analyzer/tests -q`
- Actual: `pytest` module absent.
- Root cause: audit can use `unittest`, but dependency declaration has no Python manifest.
- Fix: add `requirements-dev.txt` or `pyproject.toml` for reproducible analyzer tests.
