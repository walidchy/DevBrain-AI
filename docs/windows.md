# Windows local operation

Install the prerequisites in [README.md](../README.md), run `Setup-DevBrainAI.bat`, then run `Start-DevBrainAI.bat`. Setup builds the Java and Next.js applications without starting services. The launcher supervises loopback listeners, applies migrations and opens the workspace sign-in link. For unattended local tests use `scripts\Start-DevBrainAI.ps1 -NoBrowser`. For an orderly shutdown use Ctrl+C in the launcher or pass `-Stop`.

The state directory under LocalAppData contains persistent database files and owner-only credentials. Keep the same checkout location to reuse that state. Close the running launcher before rebuilding the Java jar. For Linux verification, the GitHub Actions workflow uses an ephemeral PostgreSQL container.

The release targets one local Windows owner. Public deployment needs a separately validated production setup, including HTTPS and tenant isolation.

## First run

Use the private link opened by the launcher. To sign in again, open the URL in `workspace-link.txt` from the printed state directory. The link rotates when the launcher restarts. The browser exchanges its fragment for a revocable session and clears the fragment. Keep the state directory and sign-in link private.

The workspace listens on `127.0.0.1:3200`, the Java health API on `127.0.0.1:8180`, and PostgreSQL on `127.0.0.1:55432`. Check **Runtime health** for readiness. PostgreSQL credentials are DPAPI-encrypted for the Windows owner. Keep the checkout path stable to reuse its database, repository indexes and conversations.

Generate a fictional Git working tree with `.\scripts\New-DevBrainSample.ps1`. Choose **Import repository**, paste the returned folder and name it **Orbit Ledger**. After indexing, search for `calibrate` in Explorer or follow the local import from `report.ts` in Dependencies. Removing the registration from DevBrain leaves the sample files on disk.

## Configuration and recovery

- Stop the launcher before rebuilding. Build dependencies require network access on the first setup. The core workbench runs independently of Ollama.
- Leave framework overrides such as `SPRING_DATASOURCE_*` and `SERVER_*` unset for launcher-managed operation. See [database configuration](database.md) for the migration and runtime boundary.
- Scan limits default to 6,000 files, 512 KiB per file and 64 MiB of candidate text. The environment variables `DEVBRAIN_SCAN_MAXFILES`, `DEVBRAIN_SCAN_MAXFILEBYTES` and `DEVBRAIN_SCAN_MAXBYTES` override them. An aggregate-budget failure preserves the prior successful index.
- If a port is occupied, inspect its listener with `Get-NetTCPConnection -LocalPort 3200,8180,55432 -State Listen`. Stop the process through its own launcher. DevBrain refuses to take over unrelated listeners.
- If the launcher reports a missing jar or build ID, run `Setup-DevBrainAI.bat`. If your execution policy blocks a script, use your machine's approved policy for trusted local scripts.
- After an unexpected shutdown, use `pg_ctl status -D "<printed state path>\postgres"` to confirm the leftover cluster. Use `pg_ctl stop -m fast` with the same data directory for an orderly stop. Keep the database files intact.
