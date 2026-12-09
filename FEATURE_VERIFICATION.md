# Feature Verification Matrix

## Status definitions

- Verified: normal path exercised and evidence recorded.
- Partial: code exists and one path works, but acceptance is incomplete.
- Defective: confirmed failure or incorrect behavior.
- Not implemented: no normal application implementation found.

| Feature | Status | Evidence |
| --- | --- | --- |
| Launcher startup | Partial | 3200/8180/55432 startup verified |
| Lock/private-link sign-in | Verified | private hash exchanged with session cookie |
| Password login/account | Not implemented | no account model |
| Logout/session lock | Partial | lock endpoint exists; password account absent |
| Repository import | Partial | existing import API/UI and JUnit fixtures |
| Remote Git import | Not implemented | local Git roots only |
| Repository index | Verified | 402 indexed files across 3 repos |
| Incremental indexing | Partial | hash reuse implementation and tests |
| Python parsing | Partial | AST analyzer and persisted documents |
| JS/TS parsing | Partial | parser implemented and existing fixtures |
| PHP parsing | Not implemented | unsupported index only |
| Java parsing | Not implemented | unsupported index only |
| Source explorer | Partial | browser route and source APIs exist |
| Exact/symbol search | Partial | syntax symbol API |
| Lexical search | Verified | 1,555 search chunks |
| Semantic search | Partial | Local Ollama embeddings and exact cosine implemented; live catalog indexing/query acceptance pending |
| Hybrid search | Partial | RRF fuses lexical and semantic ranks; no labeled relevance evaluation |
| Ollama provider | Partial | real model discovery and chat |
| External provider | Not implemented | fixed Ollama URL |
| Streaming/cancel | Not implemented | blocking HTTP response |
| Conversation persistence | Partial | 2 records plus list/delete backend |
| Conversation rename UI | Partial backend | no frontend rename control |
| RAG | Partial | Hybrid evidence path implemented; answer quality and live repository evaluation pending |
| Verified citations | Partial | Model IDs are checked against retrieved IDs; no citation is synthesized; claim support is not verified |
| Embedding model | Partial | Local Qwen3 0.6B returns 1,024-dimensional vectors; repository batch indexing needs live verification |
| Vector storage | Partial | Migration 007 adds repository/file-scoped JSONB vectors; live migration and query check pending |
| Dependency list | Partial | evidence API and UI |
| Interactive graph | Not implemented | no graph UI |
| API intelligence | Not implemented | no route extraction |
| Database intelligence | Not implemented | no schema extraction |
| Security findings | Not implemented | no static findings |
| Code quality | Partial | 2 rules |
| Git history | Partial | branch, revision and bounded commits |
| Documentation | Partial | editable Markdown draft |
| Improvement tasks | Partial | CRUD API/UI |
| Learning mode | Partial | documentation journal, no interactive learning |
| AI evaluation | Not implemented | no labeled dataset or metrics |
| Playwright | Blocked then in progress | missing Chromium, installation started |
| Production build | Verified | Next build and Spring package succeeded |
