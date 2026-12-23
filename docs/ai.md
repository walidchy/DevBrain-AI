# AI release status

The workbench exposes a repository-assistant slice backed by the locally installed Ollama runtime. The provider endpoint is loopback-only, model discovery reads `/api/tags`, and generation uses actual `/api/chat` inference. Repository questions combine PostgreSQL keyword evidence with local semantic retrieval over repository-scoped embeddings, then send bounded evidence to the model. The backend labels each passage with an `[E1]`-style evidence ID, repeats the citation rule after the passages and only returns citations that refer to retrieved, repository-owned file ranges.

The first verified local model is `qwen2.5-coder:1.5b`, GGUF Q4_K_M, 986 MB, with Ollama-reported embedding length 1536 and context length 32768. The model is licensed through its upstream distribution; this release performs no external-provider transmission and exposes no credentials.

Conversations and messages are persisted in PostgreSQL by repository. The assistant UI provides provider/model status, new, delete and saved-conversation actions, a source-citation panel, copy support and verified citation navigation. Search remains available independently of provider availability.

When a send fails, the draft stays in the composer for retry. Deleting saved messages requires a separate confirmation. If there are no matching passages, the API saves an insufficient-evidence reply and records `provider: "none"`.

The chat selector lists locally installed models that advertise Ollama's completion capability. The backend checks capabilities before sending repository evidence, filters out remote model metadata and restricts the provider origin to loopback. The embedding model is checked separately for embedding support. [Ollama API schema](https://github.com/ollama/ollama/blob/main/docs/openapi.yaml)

Semantic retrieval uses Ollama `qwen3-embedding:0.6b`, PostgreSQL JSONB vectors and exact cosine ranking in Java, fused with lexical ranks using reciprocal-rank fusion. This has been exercised in a local hybrid query, but relevance remains unmeasured: there is no labeled evaluation set, and latency/RAM have not been benchmarked. No synthetic answer or prewritten provider response is used; inference is recorded separately from retrieval and citation validation.

`TextSearchIndex` defines the source chunks. `EmbeddingIndex` computes up to 16 chunks per authorized request and checks source hash, index version, model and vector dimensions at retrieval. `AiApi` puts up to six passages in the generation prompt. The response keeps model-cited locations and retrieved passages separate. Review citation support and prompt-injection handling before relying on an answer. Exact similarity loads current repository vectors in Java, so larger catalogs still need measurements.
