# Verification

Run `.\mvnw.cmd -B -ntp verify` from the backend directory. From the checkout root run the Python and Node parser tests after installing the frontend dependencies.

```powershell
python -I -B -m unittest discover -s analyzer/tests -v
node --test analyzer/tests/typescript_symbols.test.cjs
```

Build the frontend, launch the local stack and set `DEVBRAIN_TEST_LINK_FILE` to the private launcher link file, `DEVBRAIN_LIVE=1` and `PLAYWRIGHT_CHANNEL=msedge`. Run `npm.cmd run test:e2e` from `frontend`. The integration journey creates, edits and removes its own disposable repository. Set `DEVBRAIN_SCREENSHOTS` to an output directory to capture the desktop and phone fixture views and repeat the symbol layout and accessibility checks.

The frontend browser suite covers repository access, import, syntax ranges, source edits, parse errors, dependency evidence and safe text display. Fixture-based tests are distinct from measurements on the three authorized catalogs. See [PROGRESS.md](PROGRESS.md) for observed results.
