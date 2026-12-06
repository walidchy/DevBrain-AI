# Local API

The browser calls the same-origin Next.js API. Spring owns validation and records. See [Architecture](ARCHITECTURE.md#versioned-local-api) for catalog and scan routes.

| Browser path | Result |
| --- | --- |
| GET /api/health | Web-facing liveness and readiness |
| POST /api/session | Exchange a valid launcher grant for a bounded browser session |
| DELETE /api/session | Revoke and clear the current browser session |
| GET /api/v1/repositories/{id}/syntax | Syntax counts, run progress, duration and last fully successful run |
| GET /api/v1/repositories/{id}/files/{file}/syntax | File hash, attempt state and current syntax facts |
| GET /api/v1/repositories/{id}/symbols?q=… | Up to 60 case-insensitive matches with file ID and source span |
| GET /api/v1/repositories/{id}/dependencies/{file} | Bounded incoming and outgoing import evidence |
| GET /api/v1/repositories/{id}/search?q=… | PostgreSQL lexical search with optional `language` and `path` filters |
| GET /api/v1/repositories/{id}/quality | Current long-function and parameter-count findings with evidence spans |
| GET /api/v1/repositories/{id}/improvements | Repository improvement tasks |
| POST /api/v1/repositories/{id}/improvements | Create a task with title, notes, status and priority |
| PATCH or DELETE /api/v1/repositories/{id}/improvements/{task} | Edit or delete a repository-scoped task |
| GET /api/v1/repositories/{id}/files/{file}/content | Scoped preview with a verified content hash. A changed or excluded file produces 409. |

All line spans are inclusive and one-based. Search results are indexed evidence. Opening them verifies the current source version. Browser writes require the exact local origin.
