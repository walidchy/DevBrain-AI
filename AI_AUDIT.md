# AI Audit

## Actual AI architecture

The implemented generative path is:

1. Spring authenticates the launcher bearer/session.
2. `AiApi` retrieves repository keyword chunks using PostgreSQL full-text search.
3. The backend opens the authorized file preview and captures bounded line ranges.
4. Evidence IDs are assigned to up to six retrieval records.
5. A system prompt and source evidence are sent to Ollama `/api/chat`.
6. Ollama generates a response with `qwen2.5-coder:1.5b`.
7. Backend validates `[E#]` markers only against retrieved IDs.
8. The answer and evidence are persisted in PostgreSQL.

There is no query embedding, source embedding, vector table, semantic retrieval, symbol matching in all cases, dependency expansion or reciprocal-rank fusion.

## Components

| Component | Actual status |
| --- | --- |
| Generative model | Ollama `qwen2.5-coder:1.5b`, 986 MB, Q4_K_M |
| Inference engine | Ollama 0.40.21 |
| Embedding model | Not implemented |
| Vector storage | None |
| Chunking | Existing 32-line lexical chunks with overlap behavior |
| Retrieval | PostgreSQL `tsvector`/`ts_rank_cd` keyword search |
| Prompt orchestration | Direct Java string construction |
| Streaming | Not implemented |
| Cancellation | Not implemented |
| Citations | Backend evidence IDs and source hash/line metadata |
| Conversations | PostgreSQL persistence |
| External provider | Not implemented |

## Real inference result

The live Sentinel AI question:

> How does Sentinel AI generate synthetic datasets?

returned a real Ollama-generated answer. The response was based on retrieved `README.md` evidence and did not execute repository code. The model omitted citation markers, so the backend fallback appended a verified evidence reference.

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

- Retrieval is lexical and can miss synonymous concepts.
- Prompt source is only the first 6,000 characters of bounded chunks.
- Evidence is tied to repository and file hash.
- Stale file previews are rejected by the existing file API.
- The model is told source text is untrusted.
- No prompt-injection fixture evaluation has been performed.
- A model-cited ID is restricted to the retrieved ID set.
- Citations do not prove the answer used the cited text correctly.

## Blocked work

Real semantic retrieval, Precision@k, Recall@k, MRR, embedding quality and answer quality scoring are blocked until:

- A pretrained embedding model is selected and licensed.
- Question/source vectors use the same embedding space.
- A persistent vector index or exact local index is implemented.
- A hand-labeled evaluation dataset exists.
