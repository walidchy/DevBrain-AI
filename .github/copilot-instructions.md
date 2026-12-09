# Copilot instructions

Follow the repository guidance in [AGENTS.md](../AGENTS.md), including its incremental Git workflow.

For each meaningful change, inspect the diff, run relevant checks, stage only the intended files, review the staged diff for sensitive or unrelated content, create one focused Conventional Commit, and push it to the authorized branch before moving on. Keep commits genuine and independently reviewable; do not batch unrelated work or create activity for its own sake.

Use the configured Git author identity without changing Git configuration. Verify the identity's GitHub association through authorized account information when available; disclose when verification is unavailable. Do not add AI co-author trailers. Never commit secrets, imported-project source, database contents, model binaries, runtime artifacts or temporary files. Do not force-push, rewrite history, bypass branch protection or overwrite unrelated work. If validation or push fails, resolve it safely before claiming completion.

Routine commits and pushes are authorized without repeated confirmation, subject to mandatory platform permissions and repository protections. At task completion, summarize meaningful changes, commit hashes, push status, checks and remaining work.
