# DevBrain AI implementation matrix

The release is local-first. A feature is "Implemented and verified" only when its normal application path has been exercised. "Implemented but partially verified" denotes a narrower implementation or incomplete acceptance coverage. "Blocked" requires specific observed evidence.

| Area | Status | Evidence and open acceptance cases |
| --- | --- | --- |
| Windows startup and health | Implemented and verified | The launcher binds to loopback and supervises Next.js, Spring and PostgreSQL. Readiness checks use PostgreSQL. |
| Local repository management | Implemented and verified | Import, validation, archive, restore, refresh and catalog removal are covered by the live browser journey. |
| Launcher sign-in and workspace lock | Implemented and verified | The launcher grant is exchanged for an opaque session. Browser and API tests verify expiry metadata, cookie settings, local-origin checks and token revocation. Forced expiry and account settings have limited coverage. |
| Local folder import and opening an existing repository | Implemented and verified | The selector makes name search distinct from import. A pasted path can populate the import form. |
| Native folder picker and import preflight | Not implemented | The form validates and authorizes a manually supplied absolute Git folder. |
| Public and private Git imports | Not implemented | Require authorized pinned imports, credential controls and destination restrictions. |
| Repository scanning | Implemented and verified | Scoped, bounded read-only indexing and preview tested against disposable repositories and the three authorized local catalogs. |
| Python and JS/TS syntax intelligence | Implemented and verified | Persisted symbols, outlines, hash links, incremental reuse and parse recovery. Tested Python, JS and TS on authorized repositories and TSX in the parser suite. |
| PHP/Java parsing | Not implemented | Files remain visible in the index. |
| Direct dependencies | Implemented and verified | Indexed file relationships and declaration links for supported Python and JS/TS imports. Graph layouts, cycles and other architecture layers remain open. |
| API and database intelligence | Not implemented | Framework endpoint extraction and DB schema views remain open. |
| Keyword and exact symbol search | Implemented and verified | PostgreSQL ranks repository-scoped text ranges. Symbol navigation filters by name. Actual query and citation measurements are in PROGRESS.md. |
| Semantic/hybrid search, embeddings and vector storage | Implemented but partially verified | Local Ollama embeddings, repository-scoped JSONB vectors, exact cosine ranking and reciprocal-rank fusion are implemented. A local query returned lexical and semantic evidence. A labeled relevance set and latency/RAM measurements remain open. |
| AI inference acceptance | Implemented but partially verified | A live browser run indexed a disposable fixture, generated a real answer with local qwen2.5-coder:1.5b, opened a model-supplied citation at the expected line, and reopened and deleted the saved conversation. An earlier run omitted citation markers. Evaluation on a labeled query set remains open. |
| RAG assistant and evaluation lab | Implemented but partially verified | Repository-scoped Ollama chat, hybrid evidence retrieval, citation validation and persisted conversations are implemented. Relevance and claim-level support are not measured; a repeatable labeled evaluation lab remains open. |
| Two syntax-based quality rules | Implemented and verified | Function length and parameter-count review rules link to source. Complexity, duplication, hotspots and broader rules remain open. |
| Defensive security findings | Not implemented | Application boundary verification is documented separately from project finding analysis. |
| Markdown overview draft | Implemented and verified | Editable Markdown overview and export. API, schema, module narratives and other formats remain open. |
| Improvement task basics | Implemented and verified | Scoped task creation, editing, statuses, priorities and removal. Tags, evidence links and finding conversion remain open. |
| Git intelligence | Implemented but partially verified | Basic branch, revision and bounded first-parent log work. File history, diffs and hotspots remain. |
| Learning and evaluation | Implemented but partially verified | The project has a code-based learning journal. Interactive learning and measured retrieval evaluation remain open. |
| UI, accessibility and observability | Implemented but partially verified | Desktop/mobile shell and real readiness and indexing progress. Extended metrics, assistive-technology and broader device review remain open. |
| Release acceptance | Implemented but partially verified | CI verifies the delivered local workbench. Full-product acceptance depends on the open journeys above. |

See [PROGRESS.md](../PROGRESS.md) for observed results and [ROADMAP.md](../ROADMAP.md) for the order of remaining work.

## Open release findings

- Assistant responses are blocking. Streaming, cancellation, conversation rename, pagination and richer source-safe formatting remain open. Retrieval does not expand through the symbol or dependency graph.
- The assistant has a local provider only. Any future remote integration needs opt-in and provider address validation before sharing evidence. See [AI details](ai.md) and [security boundaries](security.md).
- Repository metadata and analysis load independently. Review loading and stale-index states on slow disks. Keep the private-link recovery flow and the planned account model distinct.
- Repeat acceptance with physical phones, assistive technology and cross-browser coverage. Check reduced motion, assistant reading order and keyboard citation navigation. Current browser and layout checks are recorded in [progress](../PROGRESS.md).
- Keep range integrity, migration coverage and citation contracts under test. Bundled size, startup cost and large-catalog retrieval have separate measurement requirements.

## Earlier audit evidence

The December 6 reports predate the local release checks above. Browser installation, dedicated navigation, embeddings and removal of synthetic citations were verified in subsequent checkpoints. The historical findings and test observations are available at the last revision containing the reports.

- [AI audit](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/AI_AUDIT.md)
- [Technical audit](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/AUDIT_REPORT.md)
- [Issue register](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/BUGS_AND_ISSUES.md)
- [Design audit](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/DESIGN_AUDIT.md)
- [Feature matrix](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/FEATURE_VERIFICATION.md)
- [Improvement plan](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/IMPROVEMENT_ROADMAP.md)
- [Security audit](https://github.com/walidchy/DevBrain-AI/blob/2b5ebb5e6a5137b9ada05bbff313398bb6b70a3b/SECURITY_AUDIT.md)
