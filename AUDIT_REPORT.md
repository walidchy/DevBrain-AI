# Comprehensive Technical Audit

Audit date: 2026-12-08

## Executive summary

DevBrain AI is a functioning local workbench for repository cataloging, read-only source inspection, syntax facts, lexical search and a small Ollama-backed assistant prototype. It is not a complete local AI or software-engineering platform.

The most important verified result is that the application launches, PostgreSQL is healthy, the private launcher sign-in works, three repositories are indexed, 402 source files are stored in the catalog, 1,555 PostgreSQL search chunks exist, Ollama serves a real 1.5B Q4_K_M model and a live Sentinel AI question reached `/api/chat` and returned generated text.

This is not equivalent to verified RAG. The assistant uses PostgreSQL keyword/symbol retrieval and source previews; there is no embedding model, vector index, semantic retrieval, streaming, external provider abstraction or retrieval evaluation.

## Scope and evidence

### Runtime

- Workbench: loopback `127.0.0.1:3200`
- Spring: loopback `127.0.0.1:8180`
- PostgreSQL: native cluster on `127.0.0.1:55432`
- Physical memory: 15.64 GiB usable report
- Free disk: 182.39 GiB
- Ollama: 0.40.21
- Ollama model: `qwen2.5-coder:1.5b`, 986 MB, GGUF Q4_K_M
- Ollama context reported by the model: 32768
- Ollama embedding length reported by the model: 1536

### Source inventory

Tracked application source and documentation counts:

| Type | Files | Lines |
| --- | ---: | ---: |
| Java | 25 | 2,872 |
| TSX | 34 | 4,086 |
| TypeScript | 12 | 1,097 |
| CSS | 3 | 2,106 |
| Python | 2 | 231 |
| SQL | 7 | 155 |
| Markdown | 15 | 883 |
| PowerShell | 1 | 153 |
| Workflow YAML | 1 | 65 |

Excluding dependencies, generated output and runtime artifacts, the audit found 176 source/documentation files. These counts distinguish application source from `node_modules`, `.next`, `target`, screenshots and local database state.

### Database inventory

Read-only inspection found 14 catalog tables/views and:

- 3 repositories
- 402 indexed files
- 1,555 keyword chunks
- 2 persisted conversations

The audit did not inspect private source bytes through a public report.

### Test evidence

- Spring/JUnit: 15 tests passed.
- Python `unittest`: 8 tests passed.
- Frontend TypeScript: passed.
- Frontend production build: passed.
- npm production dependency audit: zero vulnerabilities.
- Playwright: initially blocked because Chromium was absent. Installation began during the audit.

## Feature verification summary

| Area | Classification | Evidence |
| --- | --- | --- |
| Repository catalog | Implemented and verified | 3 repositories and 402 files exist |
| Scanner and exclusions | Implemented and partially verified | Existing JUnit fixtures and 402-file catalog |
| Python/JS/TS parsing | Implemented and partially verified | JUnit and unittest/analyzer evidence |
| PHP/Java parsing | Not implemented | Files remain unsupported |
| Source explorer | Implemented and partially verified | Browser route and source APIs exist |
| Direct dependencies | Implemented and partially verified | Evidence API exists; no graph UI |
| Keyword search | Implemented and verified | 1,555 search chunks |
| Semantic/hybrid search | Not implemented | No embeddings or vector storage |
| Ollama assistant | Implemented and partially verified | Real provider call and generated response |
| RAG | Implemented at keyword level only | Prompt includes keyword source previews |
| Conversations | Implemented and partially verified | PostgreSQL tables and 2 records |
| External providers | Not implemented | Ollama URL only |
| Password authentication | Not implemented | Launcher opaque key remains the only login |
| Account management | Not implemented | No password, account or recovery system |
| API/database intelligence | Not implemented | No route/schema extraction |
| Architecture graph | Not implemented | Dependency panel is tabular/list-based |
| Security findings | Not implemented | No static finding engine |
| Code quality | Partial | 2 syntax rules |
| Git intelligence | Partial | branch, revision and bounded history |
| Documentation | Implemented and partially verified | Markdown draft/export |
| Technical debt | Partial | improvement task CRUD |
| Learning mode | Partial | journal and documentation, no interactive mode |
| Application settings | Partial | repository settings only |

## Professional scoring

Scores are evidence-based:

| Category | Score | Reason |
| --- | ---: | --- |
| Functional completeness | 4/10 | Strong catalog and source foundations; major AI, graph and security gaps |
| Architecture | 6/10 | Appropriate local monolith topology, but assistant endpoint remains coupled to repository controller package |
| Frontend code quality | 6/10 | Compiles and has route structure, but oversized client components and limited test coverage remain |
| Backend code quality | 7/10 | Clear Spring services and defensive source APIs; limited validation in some additions |
| Database design | 7/10 | Strong foreign keys and migrations; no AI/vector tables |
| AI implementation | 4/10 | Real Ollama generation exists; embeddings and RAG components are missing |
| AI answer quality | 4/10 | One real generated answer, but no citation-emitting response and no labeled evaluation |
| Retrieval quality | 4/10 | Lexical retrieval exists; semantic/hybrid recall is unmeasured |
| Security | 6/10 | Loopback and authorization exist; no password auth, CSRF, or external-provider controls |
| Performance | 6/10 | Local CPU stack fits; Ollama impact not benchmarked |
| UI/UX | 6/10 | Professional baseline shell, but incomplete navigation and many partial views |
| Responsive design | Blocked | Automated suite missing browser initially; manual tests remain incomplete |
| Accessibility | 6/10 | Existing design tests and browser semantics, but new routes/dialog changes need axe verification |
| Testing | 6/10 | 23 unit/integration tests plus build tests; Playwright suite blocked and critical AI integration lacks coverage |
| Documentation | 5/10 | Extensive but some stale statements and late feature claims |
| Maintainability | 6/10 | Clear project boundaries, but generated and runtime state requires cleaner organization |
| DevOps | 5/10 | Launcher and CI exist; port/conflict and service recovery need more verification |
| Production readiness | 2/10 | Local-only, single owner, no password auth, no HTTPS or multi-user isolation |

## Ten highest-priority issues

1. Authentication remains launcher-token based, not a password account system.
2. No real semantic embeddings or vector search exist.
3. RAG evidence is keyword-only and lacks symbol/dependency expansion.
4. AI interface is not streaming or cancellable.
5. PHP and Java parsing remain unsupported.
6. Architecture graph is not interactive or graph-based.
7. No API or database intelligence extraction.
8. No static security findings engine.
9. Playwright test execution was blocked by missing browser binaries and live suite coverage is limited.
10. Documentation and implementation matrix contain stale or unverified status claims in some areas.
