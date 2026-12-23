# Verification

For a complete rebuild from the checkout root, run `.\Setup-DevBrainAI.bat` with the launcher stopped. To rebuild only Spring, run `.\mvnw.cmd -B -ntp verify` in `backend`. In `frontend`, run `npm.cmd ci`, `npm.cmd run build` and `npm.cmd run typecheck`. Use `npm.cmd run dev` for frontend hot reload with the production launcher stopped. The shell reports a disconnected API until a backend is available.

For a standalone database, apply every numbered migration in `scripts/database/migrations` and use the grants in `scripts/database/bootstrap.sql`. Supply the JDBC URL, runtime username, `DEVBRAIN_DB_PASSWORD` and an independently generated 64-character hexadecimal `DEVBRAIN_ACCESS_TOKEN` to the backend process. Keep the grant and password out of source control.

Run `.\mvnw.cmd -B -ntp verify` from the backend directory. From the checkout root run the Python and Node parser tests after installing the frontend dependencies.

```powershell
python -I -B -m unittest discover -s analyzer/tests -v
node --test analyzer/tests/typescript_symbols.test.cjs
```

Build the frontend, launch the local stack and set `DEVBRAIN_TEST_LINK_FILE` to the private launcher link file, `DEVBRAIN_LIVE=1` and `PLAYWRIGHT_CHANNEL=msedge`. Run `npm.cmd run test:e2e` from `frontend`. The integration journey creates, edits and removes its own disposable repository. Set `DEVBRAIN_SCREENSHOTS` to an output directory to capture the desktop and phone fixture views and repeat the symbol layout and accessibility checks.

To use Playwright's Chromium instead of Edge, install it with `npx.cmd playwright install chromium` and leave `PLAYWRIGHT_CHANNEL` unset. See the [design system](../DESIGN_SYSTEM.md) for the browser acceptance matrix and the [learning journal](../LEARNING.md) for the source reading order.

The frontend browser suite covers repository access, import, syntax ranges, source edits, parse errors, dependency evidence and safe text display. The full-stack fixture also checks assistant knowledge coverage and persistence of a no-evidence response. CI applies every numbered catalog migration to its disposable PostgreSQL instance. This assistant check exercises the database and same-origin API without requiring a running model. See [PROGRESS.md](../PROGRESS.md) for real inference and catalog measurements.

| Test file | What it checks |
| --- | --- |
| `tests/units.spec.ts` | Highlighting keeps every character, the repository map fills its area without an overlap and languages keep their colours. |
| `tests/sample.spec.ts` | The homepage demo equals a fresh scan of Orbit Ledger. Every view of the sample fits four widths and passes axe in both themes. `DEVBRAIN_RECORD=1` records the demo again. |
| `tests/model.spec.ts` | A local model answers two questions about the sample, and a citation opens its lines. Needs `DEVBRAIN_MODEL=1` and Ollama. |
| `tests/repository.spec.ts` | The whole journey from import to removal of a disposable repository. |

Two workflows run these tests. `verify.yml` starts PostgreSQL, Spring Boot and the production build on every push. `assistant.yml` adds Ollama with the default chat and embedding models. It runs when the assistant, its test or the workflow changes, and it prints each answer in its log.

For a manual first-run check, create a sample with `node scripts/new-sample.mjs` or `scripts\New-DevBrainSample.ps1`. It copies [Orbit Ledger](../samples/orbit-ledger) into a new Git working tree. Import the printed folder, open `calibrate` in Explorer, follow the import of `calibrateAll` from `report.ts`, then remove the sample from the catalog. The sample directory stays on disk.

Orbit Ledger is a small telemetry project with 41 files, ten commits, a session check, a Python importer and three functions that match a quality rule. Its own tests run with `node --test tests/*.test.ts` and `python -m unittest discover -s tests` inside `samples/orbit-ledger`.
