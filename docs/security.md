# Local security boundaries

The Windows owner starts DevBrain on loopback. The launcher stores PostgreSQL credentials with DPAPI and writes the current sign-in link inside the owner's state directory. Spring exchanges the launcher grant for a short-lived browser token. Sign-out revokes that token. Restarting DevBrain replaces the launcher grant and clears all browser sessions. The loopback HTTP cookie is HttpOnly and SameSite=Strict. A shared or network deployment would require a different authentication and TLS model.

Registration grants path-specific, read-only access to an explicit Git directory. The scanner rejects linked roots, junctions and disallowed paths and applies source filters before passing data to any parser. Preview rechecks the path, exclusions and digest. Automatic secret detection has limited coverage. Treat all index data, including searchable terms and syntax metadata, as private.

The parser subprocess accepts bytes on stdin and uses trusted platform scripts and executables. It inherits no catalog capabilities or service credentials. Spring bounds file size, elapsed time and output, validates the hash and ranges and limits concurrency to one parser in the worker. Parser helpers are ordinary child processes under the Windows user, with no OS-level sandbox. Repository text remains untrusted anywhere it is displayed.

The browser talks to a same-origin proxy. Spring enforces access, and query parameters remain data in parameterized SQL. React displays source and labels as text. Defensive analysis of imported projects is tracked in the [implementation matrix](status.md).

Chat and embedding requests use the shared loopback Ollama client with redirects and proxy routing disabled. The client checks the model's upstream metadata and required capability before sending repository content. DevBrain's trust boundary includes the local Ollama runtime managed by the owner.

Public or multi-user operation would require durable session management, account recovery and sign-in rate limiting, HTTPS, and independent isolation tests. Open verification includes broader input validation and Windows junction cases. Rich assistant formatting would require a renderer that rejects raw HTML. Bounded source context and prompt instructions reduce exposure to untrusted repository text. Prompt-injection resistance still needs dedicated evaluation.
