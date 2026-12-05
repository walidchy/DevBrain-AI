# DevBrain AI

DevBrain AI is a local engineering workbench for learning how software moves from raw source files to an architecture graph and evidence-backed answers. Milestone one ships the landing page, interactive **platform** diagram, workspace shell, ten-stage roadmap, and live runtime checks. The repository collection starts empty. Importing code begins in milestone two.

## Install on Windows 11

Use a normal Windows account. Install Git, Node.js 22.12+ with npm (Node 24 LTS is a suitable choice), JDK 21 or 25 with `java` and `javac`, and native PostgreSQL 18 with its server and command-line tools. Add PostgreSQL's `bin` folder to your user PATH and reopen PowerShell. The launcher creates a separate cluster, so an existing PostgreSQL service can keep using port 5432. Setup requires internet access for build dependencies. The built application runs locally, including its fonts.

```powershell
git clone https://github.com/walidchy/DevBrain-AI.git
cd DevBrain-AI
node --version
npm.cmd --version
java -version
javac -version
Get-Command initdb.exe,pg_ctl.exe,psql.exe
```

If you already have this checkout, open PowerShell at its root and skip cloning. Use a trusted checkout of DevBrain AI. The launch and build commands belong to the platform itself.

## Build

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

Double-click **Start-DevBrainAI.bat**, or run `.\Start-DevBrainAI.bat` in PowerShell. The first launch initializes PostgreSQL and can take longer while it syncs data. Open **http://127.0.0.1:3100** when the launcher prints the address. It starts the built frontend and a Java API with a 256 MiB heap limit. The launcher window stays open to supervise both processes.

| Service | Local endpoint | Expected result |
| --- | --- | --- |
| Web interface | http://127.0.0.1:3100/dashboard | Empty repository collection and two runtime checks |
| Browser-facing health | http://127.0.0.1:3100/api/health | Boolean `live`, `ready`, and a timestamp |
| API liveness | http://127.0.0.1:8180/actuator/health/liveness | HTTP 200 while the API can serve requests |
| API readiness | http://127.0.0.1:8180/actuator/health/readiness | HTTP 200 when the API can acquire a database connection, otherwise 503 |
| PostgreSQL | `127.0.0.1:55432/devbrain` | Authenticated SQL connections |

Press **Ctrl+C in the launcher window** for orderly shutdown, or run this from a second PowerShell in the same checkout:

```powershell
.\scripts\Start-DevBrainAI.ps1 -Stop
```

Data persists across launches under `%LOCALAPPDATA%\DevBrainAI\<checkout-hash>\`. The launcher prints the exact location. Moving the checkout selects a different state directory. It contains the cluster, service logs and two user-bound DPAPI-encrypted credentials. The launcher supplies a temporary owner-readable password file to `initdb` and removes it after initialization. Admin credentials reach the provisioning client, and only the application password is passed to Java. Use the printed log directory to diagnose startup. Never share this directory or use it as a repository import source.

### Configuration and development

The launcher owns the loopback addresses and ports above. Leave framework overrides such as `SPRING_DATASOURCE_*` and `SERVER_*` unset when using it. Database settings, pool limits and health exposure live in `backend/src/main/resources/application.properties`. No API key, dotenv file, GPU, Python environment or Docker daemon is needed.

For frontend hot reload, stop the stack, run `npm.cmd run dev` in `frontend` and visit port 3100. The shell remains usable and reports the disconnected backend. To run Spring independently against your own PostgreSQL, provision a dedicated login with CONNECT permission, supply `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `DEVBRAIN_DB_PASSWORD` in the **backend process environment**, then run `.\mvnw.cmd spring-boot:run` in `backend`. Keep credentials out of command history, frontend environment variables and Git.

### Troubleshooting

- **Port in use** — inspect the owner with `Get-NetTCPConnection -LocalPort 3100,8180,55432 -State Listen`. Stop the other launcher gracefully or release the occupied port yourself. The launcher never terminates an unrelated listener.
- **PowerShell blocks the script** — review the checkout and follow your machine's approved local script policy. The batch file honors that policy.
- **Missing jar or BUILD_ID** — finish both builds above. Use a JDK with a compiler if Maven reports a release error.
- **Unclean shutdown** — a forced window close or reboot can interrupt cleanup. Inspect the printed cluster path and process ownership. For a confirmed leftover DevBrain cluster, run `pg_ctl status -D "<printed state path>\postgres"`, then `pg_ctl stop -m fast -D "<printed state path>\postgres"`. Keep the data directory intact. User-bound credentials must be opened by the Windows account that created them.

## Verify

Backend tests run inside `mvnw.cmd verify` and exercise database failure with an unused loopback port. For browser checks, build the frontend first:

```powershell
cd frontend
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

To use an installed Microsoft Edge, set `$env:PLAYWRIGHT_CHANNEL = 'msedge'` instead of installing Chromium. With the full launcher running, set `$env:DEVBRAIN_LIVE = '1'` before the browser tests to include the real PostgreSQL round trip. Browser-only tests use controlled responses for failure and recovery. GitHub Actions defines the Linux verification path with an ephemeral PostgreSQL service.

**Manual walkthrough.** Open the landing page, select Storage on the topology diagram, switch the theme, and reload. Navigate by keyboard to Open workspace. Refresh runtime health, check both results, then follow the import milestone link. Stop the launcher and confirm all three ports are released. Restart it and check readiness again.

## Source guide

| Path | Responsibility |
| --- | --- |
| `frontend/src/app` | Landing page, dashboard, roadmap, global design tokens and same-origin health route |
| `frontend/src/components` | Interactive topology, theme control, navigation and runtime health panel |
| `backend/src/main` | Spring Boot entry point and runtime policy |
| `backend/src/test`, `frontend/tests` | HTTP contract tests and desktop/mobile browser journeys |
| `scripts` | Windows lifecycle and database provisioning |
| `.github/workflows` | Automated verification definition |

Read [ARCHITECTURE.md](ARCHITECTURE.md) for boundaries and decisions, [ROADMAP.md](ROADMAP.md) for the 60-day plan, [LEARNING.md](LEARNING.md) for a guided code tour, and [PROGRESS.md](PROGRESS.md) for verification evidence.
