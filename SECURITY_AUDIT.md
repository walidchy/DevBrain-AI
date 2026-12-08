# Defensive Security Audit

## Positive controls observed

- Spring API is bound to loopback.
- Next.js API is bound to loopback.
- PostgreSQL is bound to loopback.
- Catalog operations require a bearer/session capability.
- Repository and file preview operations are repository-scoped.
- Source previews are text-only and verify hashes.
- CSP, frame, object, form and connection restrictions are configured.
- Session cookie is HttpOnly and SameSite=Strict.
- Launch state is protected by Windows ACL.
- Database credentials are not in the browser bundle.
- Imported source repositories are not executed by the platform.

## Findings

### SEC-001: No password-based account authentication

- Severity: High
- Confidence: Confirmed
- Impact: account setup, password changes and recovery do not exist.
- Evidence: `WorkspaceSessions` only validates a random launcher owner key or issued opaque session.
- Recommendation: add Spring Security, Argon2id/bcrypt password hashing, account locking, CSRF and session revocation.

### SEC-002: Session store is process-memory only

- Severity: Medium
- Confidence: Confirmed
- Impact: restart invalidates issued sessions; no durable audit/renewal model exists.
- Evidence: `WorkspaceSessions.sessions` is an in-memory `HashMap`.
- Recommendation: persistent server-side session records for production or document restart invalidation.

### SEC-003: No explicit external-provider consent

- Severity: High
- Confidence: Confirmed
- Impact: no external source transmission can occur because no external provider exists, but privacy controls cannot be independently configured.
- Evidence: `AiApi` uses one fixed loopback Ollama URL.
- Recommendation: provider abstraction must require per-workspace consent and SSRF validation before transmission.

### SEC-004: AI model response lacks strict Markdown sanitization

- Severity: Medium
- Confidence: Confirmed
- Impact: UI currently renders assistant text in `<pre>`, so HTML is not interpreted. Markdown/code rendering is also absent, reducing XSS surface but not secure rich rendering.
- Evidence: `AssistantPanel.tsx` uses `<pre>{message.content}</pre>`.
- Recommendation: when Markdown is added, use an allowlisted renderer, deny raw HTML and test source/model content.

### SEC-005: Fixed Ollama URL is loopback in configuration

- Severity: Low
- Confidence: Confirmed
- Impact: SSRF risk is limited, but a configurable external URL without validation could become a SSRF feature.
- Evidence: `AiApi` reads `devbrain.ollama.url`.
- Recommendation: allow only loopback or explicit allowlisted origins, never free-form private network destinations.

### SEC-006: No login brute-force protection

- Severity: Medium
- Confidence: Confirmed
- Impact: future password login absent; launcher key is currently 64 random hex characters.
- Recommendation: add rate limiting and lockout only for a real password login implementation.

## Not confirmed

- SQL injection: parameterized JDBC and migration scripts were observed, but endpoint-wide dynamic query fuzzing remains incomplete.
- XSS: source text is escaped/text-rendered; no HTML parsing was observed.
- CSRF: mutation Origin checks exist for Next routes, but Spring mutating APIs depend on bearer headers/cookies; formal CSRF tests remain incomplete.
- Path traversal: existing scanner tests are present, but an independent Windows junction audit should continue.
