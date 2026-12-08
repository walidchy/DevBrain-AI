# Improvement Roadmap

## P0

No confirmed application data-integrity or active exploitation issue was found. P0 items are blocked until formal browser and fuzz testing reveal a specific defect.

## P1

1. Implement real password account authentication.
   - Spring Security
   - Argon2id/bcrypt
   - account setup, login, logout, change password, lock, recovery
   - durable session model
2. Complete Ollama RAG retrieval.
   - embeddings
   - persistent vector index or exact exact-local index
   - hybrid ranking
3. Fix Playwright test environment and execute the suite.
4. Add assistant streaming/cancellation/retry.
5. Add external provider abstraction only with explicit outbound consent.
6. Implement PHP and Java parsing.
7. Implement API/database route extraction.
8. Implement interactive graph only from actual edge data.
9. Implement static security findings.

## P2

1. Add conversation rename and pagination to UI.
2. Centralize unlock state into one dialog.
3. Add repository loading skeleton and stale-index state.
4. Add citation markers without backend fallback altering model text.
5. Add answer quality and retrieval evaluation datasets.
6. Complete responsive and Axe browser verification.
7. Improve database migrations and add AI index migration tests.
8. Add Python dependency manifest and repeatable test setup.
9. Add API contract and server integration tests for assistant/citations.

## P3

1. Improve tab overflow and mobile repository navigation.
2. Add rich Markdown/code rendering with allowlisted sanitization.
3. Add settings for model/context/output limits.
4. Update stale documentation and screenshot inventory.
5. Add bundle-size and startup measurements.
