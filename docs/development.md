# Verification

Run `.\mvnw.cmd -B -ntp verify` from the backend directory. From the checkout root run the Python and Node parser tests after installing the frontend dependencies.

```powershell
python -I -B -m unittest discover -s analyzer/tests -v
node --test analyzer/tests/typescript_symbols.test.cjs
```

Build the frontend, launch the local stack and set `DEVBRAIN_TEST_LINK_FILE` to the private launcher link file, `DEVBRAIN_LIVE=1` and `PLAYWRIGHT_CHANNEL=msedge`. Run `npm.cmd run test:e2e` from `frontend`. The integration journey creates, edits and removes its own disposable repository. Set `DEVBRAIN_SCREENSHOTS` to an output directory to capture the desktop and phone fixture views and repeat the symbol layout and accessibility checks.

The frontend browser suite covers repository access, import, syntax ranges, source edits, parse errors, dependency evidence and safe text display. The full-stack fixture also checks assistant knowledge coverage and persistence of a no-evidence response. CI applies every numbered catalog migration to its disposable PostgreSQL instance. This assistant check exercises the database and same-origin API without requiring a running model. See [PROGRESS.md](../PROGRESS.md) for real inference and catalog measurements.

For a manual first-run check, create a sample with `scripts\New-DevBrainSample.ps1`, import the printed folder, open `calibrate` in Explorer, follow the import of `calibrate` from `report.ts`, then remove the sample from the catalog. The sample directory stays on disk.
