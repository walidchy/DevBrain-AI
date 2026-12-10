# AI Audit

## Current implementation state

The assistant retrieval path now consists of:

1. Spring authenticates the launcher bearer/session.
2. `AiApi` gathers current-hash lexical results and semantic results from the authorized repository.
3. `EmbeddingIndex` calls local Ollama `/api/embed` with `qwen3-embedding:0.6b`; stored vectors are checked against file hash, chunk span and index version.
4. The backend fuses lexical and semantic ranks with reciprocal-rank fusion and selects at most six evidence passages.
5. Ollama `/api/chat` generates a response with the locally installed `qwen2.5-coder:1.5b`.
6. Backend accepts only citation IDs explicitly present in the answer and retrieved evidence set. Missing citations are not fabricated.
7. Retrieved passages and model-cited references are stored separately.

The local assistant UI exposes index counts and a repeatable, bounded indexing action. Each request indexes up to 16 chunks and 1 MB of source text in embedding batches of at most eight. Exact cosine is computed in Java over repository-filtered JSONB vectors. No external provider or vector database extension is used.

## Components

| Component | Actual status |
| --- | --- |
| Generative model | Ollama `qwen2.5-coder:1.5b`, 986 MB, Q4_K_M |
| Inference engine | Ollama 0.40.21 |
| Embedding model | Ollama `qwen3-embedding:0.6b`; local `/api/embed` smoke-tested at 1,024 dimensions |
| Vector storage | Migration 007, repository/file-scoped JSONB vectors; a real local hybrid query returned both lexical and semantic evidence |
| Chunking | Existing 32-line lexical chunks with overlap behavior |
| Retrieval | PostgreSQL lexical ranking plus exact local cosine and reciprocal-rank fusion |
| Prompt orchestration | Direct Java string construction |
| Streaming | Not implemented |
| Cancellation | Not implemented |
| Citations | Model-provided IDs validated against retrieved evidence; no synthetic citation fallback |
| Conversations | PostgreSQL persistence |
| External provider | Not implemented |

## Earlier real inference result

The live Sentinel AI question:

> How does Sentinel AI generate synthetic datasets?

returned a real Ollama-generated answer based on retrieved `README.md` evidence and did not execute repository code. The model omitted citation markers. The former fallback appended a reference despite that omission; the remediation removed this success-shaped behavior. An uncited answer is now explicitly labeled unverified and is not given a synthetic citation.

This demonstrates model and repository-prompt integration, but not answer accuracy or retrieval quality.

## Model suitability

The i5-1235U and 16 GB RAM can run the 986 MB Q4_K_M model. Suitability:

- Appropriate as an initial CPU code assistant.
- 1.5B is limited for complex cross-file reasoning.
- 32K Ollama context is much larger than the bounded prompt currently sent.
- CPU-only first-token and generation measurements were not captured in the audit.
- A 986 MB disk footprint is reasonable.

No GPU or VRAM measurement was recorded.

## Retrieval and citation risks

- Hybrid retrieval can still return irrelevant passages; no labeled retrieval evaluation exists.
- Prompt source is only the first 6,000 characters of bounded chunks.
- Evidence is tied to repository and file hash.
- Stale file previews are rejected by the existing file API.
- The model is told source text is untrusted.
- No prompt-injection fixture evaluation has been performed.
- A model-cited ID is restricted to the retrieved ID set.
- Citation identity and a current location do not prove that the passage supports the claim.
- Exact cosine reads all current vectors for one repository into the backend process; performance has not been measured on a large catalog. The calculation rescales finite values to avoid overflow and underflow.

## Blocked work

Relevance and answer-quality claims remain blocked until:

- A hand-labeled evaluation dataset exists.
- Retrieval quality is compared against the lexical baseline on that dataset.
- Claim-level support and abstention are evaluated with adversarial and unanswerable cases.

The Ollama model metadata identifies the embedding model and dimensions, but its license has not yet been independently verified for distribution.
