# DevBrain AI

DevBrain AI is a local engineering workbench. Register a Git working tree to explore its files, inspect technology evidence, read recent commits and compare successive scans. The web interface, Java worker and database run on your laptop. The platform diagram, roadmap and runtime probes from milestone one remain available.

## Install on Windows 11

Use a normal Windows account. Install Git, Node.js 22.12 or later with npm, JDK 21 or later, Python 3.13 and native PostgreSQL 18. Add the tools to PATH and reopen PowerShell. The launcher creates a separate PostgreSQL cluster. First-time setup downloads build dependencies. The core application runs locally without a model or API key.

```powershell
git clone https://github.com/walidchy/DevBrain-AI.git
cd DevBrain-AI
.\Setup-DevBrainAI.bat
.\Start-DevBrainAI.bat
```

If you already have this checkout, open PowerShell at its root and skip cloning. Use a trusted checkout of DevBrain AI. The launch and build commands belong to the platform itself.

## Rebuild manually

Setup verifies the required tools, builds and tests Spring, installs pinned npm dependencies and produces the web build. It refuses to build while this checkout's launcher holds the runtime lock. To rebuild individual components, stop the launcher and run the corresponding manual commands.

```powershell
cd backend
.\mvnw.cmd -B -ntp verify
cd ..\frontend
npm.cmd ci
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd run build
cd ..
```

The Maven wrapper downloads and verifies a pinned Maven distribution. The frontend lockfile fixes npm dependency versions. Build one component at a time on a 16 GB laptop. Rebuild the component after editing its sources.

## Start and stop

Double-click **Start-DevBrainAI.bat**, or run `.\Start-DevBrainAI.bat` in PowerShell. The first launch initializes PostgreSQL and can take longer while it syncs data. Open **http://127.0.0.1:3200** when the launcher prints the address. It starts the built frontend and a Java API with a 256 MiB heap limit. The launcher window stays open to supervise both processes.

| Service | Local endpoint | Expected result |
| --- | --- | --- |
| Web interface | http://127.0.0.1:3200/dashboard | Authenticated repository collection and two runtime checks |
| Browser-facing health | http://127.0.0.1:3200/api/health | Boolean `live`, `ready`, and a timestamp |
| API liveness | http://127.0.0.1:8180/actuator/health/liveness | HTTP 200 while the API can serve requests |
| API readiness | http://127.0.0.1:8180/actuator/health/readiness | HTTP 200 when the API can acquire a database connection, otherwise 503 |
| PostgreSQL | `127.0.0.1:55432/devbrain` | Authenticated SQL connections |

Press **Ctrl+C in the launcher window** for orderly shutdown, or run this from a second PowerShell in the same checkout:

```powershell
.\scripts\Start-DevBrainAI.ps1 -Stop
```

Data persists across launches under `%LOCALAPPDATA%\DevBrainAI\<checkout-hash>\`. The launcher prints the exact location. Moving the checkout selects a different state directory. It contains the cluster, service logs and two user-bound DPAPI-encrypted credentials. The launcher supplies a temporary owner-readable password file to `initdb` and removes it after initialization. Admin credentials reach the provisioning client, and only the application password is passed to Java. Use the printed log directory to diagnose startup. Never share this directory or use it as a repository import source.

### Import and explore

To try DevBrain with fictional data first, run the sample command from the checkout. It prints a fresh temporary Git directory each time. Enter that path under **Import repository** and use `Orbit Ledger` as the display name.

```powershell
.\scripts\New-DevBrainSample.ps1
```

After the scan completes, search for `calibrate` in Explorer or open `report.ts` in Dependencies. The sample uses local files and requires no model, package installation, or network request.

1. The launcher opens your browser. To sign in again, open the private URL in `workspace-link.txt` under the state directory printed by the launcher. Opening that URL exchanges the fragment for a browser session and removes the fragment from the address bar. The link rotates on each launch. Keep it private.
2. On **Workspace overview**, choose **Import repository** above the repository table. Enter the absolute path of a local Git working tree, an optional name and a description. **Authorize and scan** grants read access to that directory and queues its first index.
3. **Overview** shows file counts, source lines, language distribution by file count, manifests, technology evidence and first-parent commits. **Explorer** supports directory expansion, filename search, language filters, adjustable tree width and line-numbered previews. Copy code copies the complete verified file.
4. In **Explorer**, switch to **Symbols** or press **Alt+S**. Search a name or use the file outline. Selecting a definition opens its verified start line and highlights the range. Open **File information** to jump to a line, copy the relative path or copy a citation with the content hash. The **Dependencies** tab shows direct file relationships with source evidence.
5. **Refresh index** compares the current working tree with the last successful scan. **Scan history** shows actual visited and indexed counts and file changes. Cancel a pending or running scan to keep the previous index.
6. **Settings** shows the location, import date and latest successful scan. Archive disables new scans and previews. Removal deletes the catalog entry and its derived data. The working tree stays on disk.

![Repository overview with the disposable Orbit Ledger fixture](docs/screenshots/repository-overview.png)

[View the source explorer screenshot](docs/screenshots/source-explorer.png)

Use **Repositories** in the workspace navigation to open the repository list and import form, or **Runtime health** to check the local services. Old workspace bookmarks using `#repositories` or `#health` open the corresponding page. Press **Ctrl+K** (macOS **Cmd+K**) to find a destination or a registered repository. Use the arrow keys and Enter to open a result. On a phone, **Open navigation** opens the workspace drawer. Choose **Local account → Lock workspace** to end the browser session. The public [operating guide](http://127.0.0.1:3200/guide) and the interactive Orbit Ledger example on the homepage work while the workspace is locked.

**Import repository** on the Overview page and **Import local repository** in the selector both open the form on the Repositories page. Its directory input receives keyboard focus. In **Assistant**, a failed send keeps your question in the composer so you can retry. Deleting a saved conversation opens a confirmation before it removes messages.

### Configuration and development

The launcher owns the loopback addresses and ports above. Leave framework overrides such as `SPRING_DATASOURCE_*` and `SERVER_*` unset when using it. Database settings, pool limits and health exposure live in `backend/src/main/resources/application.properties`. The core stack uses local CPU execution. Python 3.13 runs the standard-library analyzer and requires no virtual environment.

For frontend hot reload, stop the stack, run `npm.cmd run dev` in `frontend` and visit port 3200. The shell remains usable and reports the disconnected backend. For a separate database, apply the numbered SQL files in `scripts/database/migrations` in order with psql as the migration owner. Grant the runtime login schema USAGE and table DML as shown in `bootstrap.sql`. Set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `DEVBRAIN_DB_PASSWORD` and a random 64-character lowercase hex `DEVBRAIN_ACCESS_TOKEN` in the backend process environment. The launcher handles this automatically on Windows. Keep passwords and workspace keys out of shell history and Git.

Scanner defaults are 6,000 indexed files, 512 KiB per file and 64 MiB of candidate text per scan. Spring properties `devbrain.scan.max-files`, `devbrain.scan.max-file-bytes` and `devbrain.scan.max-bytes` override those limits. Set the corresponding environment variables `DEVBRAIN_SCAN_MAXFILES`, `DEVBRAIN_SCAN_MAXFILEBYTES` and `DEVBRAIN_SCAN_MAXBYTES` before launching. Exceeding an aggregate budget fails the scan and preserves the previous index.

### Troubleshooting

- **Port in use** — inspect the owner with `Get-NetTCPConnection -LocalPort 3200,8180,55432 -State Listen`. Stop the other launcher gracefully or release the occupied port yourself. The launcher never terminates an unrelated listener.
- **PowerShell blocks the script** — review the checkout and follow your machine's approved local script policy. The batch file honors that policy.
- **Missing jar or BUILD_ID** — run `Setup-DevBrainAI.bat` before starting. Use a JDK with a compiler if Maven reports a release error.
- **Unclean shutdown** — a forced window close or reboot can interrupt cleanup. Inspect the printed cluster path and process ownership. For a confirmed leftover DevBrain cluster, run `pg_ctl status -D "<printed state path>\postgres"`, then `pg_ctl stop -m fast -D "<printed state path>\postgres"`. Keep the data directory intact. User-bound credentials must be opened by the Windows account that created them.

## Verify

Backend tests run inside `mvnw.cmd verify` and exercise database failure with an unused loopback port. For browser checks, build the frontend first:

```powershell
cd frontend
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

To use an installed Microsoft Edge, set `$env:PLAYWRIGHT_CHANNEL = 'msedge'` instead of installing Chromium. With the full launcher running, set `$env:DEVBRAIN_TEST_LINK_FILE` to the absolute path of the launcher's `workspace-link.txt` and `$env:DEVBRAIN_LIVE = '1'` before the browser tests to include the real PostgreSQL round trip. Browser-only tests use controlled responses for failure and recovery. GitHub Actions defines the Linux verification path with an ephemeral PostgreSQL service.

**Manual walkthrough.** Open the landing page, select Storage on the topology diagram, switch the theme, and reload. Navigate by keyboard to Open workspace. Refresh runtime health, import a disposable Git directory, open a source file and compare its lines with your editor. Refresh its index after changing the fixture. Stop the launcher and confirm all three ports are released. Restart it and check readiness again.

## Try Python symbol extraction

Milestone 3 has a standalone analyzer for development. With Python 3.13 installed, run this from the DevBrain checkout in PowerShell. The same extraction is used for Python files in the running workspace. Refresh an existing repository to populate its syntax results.

```powershell
'def health(): return True' | python -I -B analyzer/python_symbols.py
python -I -B -m unittest discover -s analyzer/tests -v
```

The first command reports a function named `health` spanning lines 1–1, alongside the SHA-256 of the actual bytes received. The tool accepts one UTF-8 input on standard input. It returns definitions, import declarations and inclusive line ranges. Syntax errors, invalid encoding and excess input have distinct statuses. Install Python 3.13 for integrated Python analysis. The TypeScript compiler comes from the frontend lockfile. The launcher opens a private sign-in link and the API issues an eight-hour revocable browser session.

## Source guide

| Path | Responsibility |
| --- | --- |
| `frontend/src/app` | Landing page, dashboard, roadmap, global design tokens and same-origin health route |
| `frontend/src/components` | Workspace shell, repository catalog, source explorer, dialogs, topology and runtime health panel |
| `backend/src/main` | Spring Boot entry point and runtime policy |
| `backend/src/test`, `frontend/tests` | Scanner policy, Git and health contract tests, plus desktop/mobile import and exploration journeys |
| `scripts` | Windows lifecycle and database provisioning |
| `.github/workflows` | Automated verification definition |

Read [ARCHITECTURE.md](ARCHITECTURE.md) for boundaries and decisions, [ROADMAP.md](ROADMAP.md) for the 60-day plan, [LEARNING.md](LEARNING.md) for a guided code tour, and [PROGRESS.md](PROGRESS.md) for verification evidence.

The **Search** tab opens scoped, hash-verified keyword matches. **Quality** reports long functions and broad signatures. **Documentation** generates an editable Markdown overview from the current catalog. **Improvements** stores repository-scoped tasks with statuses and priorities.

See [SECURITY.md](docs/security.md), [API.md](docs/api.md), [DATABASE.md](docs/database.md), [DEPLOYMENT.md](docs/windows.md), [TESTING.md](docs/development.md) and [AI.md](docs/ai.md) for module-specific details. The [implementation matrix](docs/status.md) records outstanding release criteria.

The [design system](DESIGN_SYSTEM.md) describes the shared tokens and interaction patterns. The [design review](docs/design-review/README.md) includes paired browser captures, accessibility results and cold-load measurements.
