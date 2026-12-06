# Database

The launcher provisions native PostgreSQL and runs numbered SQL migrations with an administrative connection. The runtime login uses a small JDBC pool and has limited DML rights in the catalog schema.

| Migration | Purpose |
| --- | --- |
| 001 | Repository ownership boundary, scan records, indexed file paths and hashes, statistics, Git metadata |
| 002 | Structure evidence and source line totals |
| 003 | Syntax run progress and file-scoped analysis documents. Views expose only the current successful file hash. |
| 005 | Repository-scoped improvement tasks with owner-authored notes, priority and status. |
| 004 | Hash-scoped chunk line ranges with a PostgreSQL text vector and GIN index. The full source stays in the working tree. |

On successful rescans, Spring publishes files and derived records in one transaction. A failed scan preserves the last published index. Changed files invalidate outdated rows, and removing a catalog entry cascades to its derived data. See [Architecture](ARCHITECTURE.md) for the planned ownership and snapshot model.
