# DevBrain AI engineering instructions

Read DESIGN_SYSTEM.md before modifying any frontend component, route, public asset or stylesheet. Review ROADMAP.md, PROGRESS.md and ARCHITECTURE.md for milestone boundaries and available features.

Use the existing design tokens, shell, dialog pattern, typed API client and icon library. Keep public claims tied to working behavior and maintain states for empty, loading, locked, failure and recovery. Use real, non-sensitive fixture data in screenshots.

For frontend changes, verify the production build, keyboard behavior, light and dark themes, responsive breakpoints and relevant Playwright journeys. Run accessibility checks after changes to interaction or visual hierarchy. Record the checks actually performed. Preserve backend authorization, same-origin controls, safe text rendering and the read-only boundary for imported projects. Update the five project documents and DESIGN_SYSTEM.md where behavior or conventions change.

## Incremental Git workflow

- Keep changes small, coherent and independently reviewable. Do not accumulate a milestone's worth of completed work before checkpointing.
- For each meaningful unit, inspect the diff, run its relevant validation, stage only related files, inspect the staged diff for secrets and out-of-scope data, then create a Conventional Commit and push it immediately to the authorized branch.
- Use the existing local Git author identity. Do not change global or repository Git identity unless explicitly authorized. Verify its GitHub association using authorized account information; if it cannot be verified, say so rather than guessing.
- Do not add Copilot/AI co-author trailers or other unnecessary signatures. Never create artificial activity, empty or duplicate commits, fabricated dates, or commits that only inflate contribution counts.
- Never stage credentials, tokens, private source from imported repositories, database contents, model binaries, runtime artifacts, or temporary files. Preserve unrelated worktree changes.
- Push normally; never force-push, rewrite existing history, bypass branch protections, or override required checks. If a push is rejected, investigate and resolve it safely.
- Do not commit a change whose relevant checks fail. Fix it first or leave it uncommitted and report the blocker. Continue with the next unit after a successful push; provide a concise end-of-task summary of changes, commits, push results, checks, and remaining work.
