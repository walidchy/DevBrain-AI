# AI release status

The workbench now exposes a repository-assistant slice backed by the locally installed Ollama runtime. The provider endpoint is loopback-only, model discovery reads `/api/tags`, and generation uses actual `/api/chat` inference. Repository questions combine PostgreSQL keyword evidence with source snapshots and send the bounded evidence to the model. The backend assigns `[E1]`-style evidence IDs and only returns citations that refer to retrieved, repository-owned file ranges.

The first verified local model is `qwen2.5-coder:1.5b`, GGUF Q4_K_M, 986 MB, with Ollama-reported embedding length 1536 and context length 32768. The model is licensed through its upstream distribution; this release performs no external-provider transmission and exposes no credentials.

Conversations and messages are persisted in PostgreSQL by repository. The assistant UI provides provider/model status, new, delete and saved-conversation actions, a source-citation panel, copy support and verified citation navigation. Search remains available independently of provider availability.

The next implementation increment is semantic embeddings and vector storage. PostgreSQL pgvector compatibility and the selected Sentence Transformer are not yet claimed. No synthetic answer or prewritten provider response is used; inference is recorded separately from retrieval and citation validation.
