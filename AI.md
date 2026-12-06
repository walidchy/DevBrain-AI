# AI release status

The workbench currently exposes repository-scoped text retrieval. PostgreSQL stems words, ranks matching source chunks and returns source ranges that the explorer rechecks against the file hash. This is the baseline for evaluating semantic retrieval and evidence selection.

Embeddings, vector search, generative providers, RAG conversations and retrieval evaluations are tracked in the [implementation matrix](IMPLEMENTATION_MATRIX.md). A model acceptance run requires a configured model, actual inference and verified file citations. GitHub Actions and the normal Windows startup use the local catalog and source parsers.

The Windows environment check found no Ollama or llama.cpp executable and no configured model provider variables. No model was downloaded or benchmarked during this checkpoint. Search results remain explicitly labeled as keyword matches. The release has no AI setting that would silently transmit source.
