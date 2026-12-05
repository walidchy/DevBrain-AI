# Project progress

## Milestone 1 · Workbench foundation

Verified on Windows 11 on 2026-12-05. The local release contains a Next.js landing page, selectable runtime diagram, persisted light/dark theme, dashboard shell, roadmap view, Spring health API, and a native PostgreSQL cluster. The full 60-day plan is in [ROADMAP.md](ROADMAP.md).

| Check | Observed result |
| --- | --- |
| Maven wrapper verify | Java 21 target built on JDK 25. Three JUnit HTTP tests passed: live during database loss, readiness 503, environment endpoint unavailable |
| Frontend build | Clean `npm ci`, optimized Next.js build and standalone TypeScript check passed on Node 26.13.1 |
| Browser journeys | Six Playwright cases passed in Microsoft Edge across desktop and mobile emulation, including the real dashboard → Next.js → Spring → PostgreSQL path |
| Initial launch | The batch entry point initialized a dedicated PostgreSQL 18.3 cluster, created the application login, waited for readiness and served the UI |
| Credential storage | State-directory ACL showed only the current user with full control. The initial password file was removed after setup. Persistent credentials use Windows DPAPI |
| Network binding | The web, API and database listeners were each observed on IPv4 loopback |
| Database outage | Stopped the project cluster. Spring liveness returned 200. The web health response returned 503 with `live=true` and `ready=false` |
| Recovery | Restarted the same cluster. The next web health response returned 200 with both flags true |
| Competing launch | A second launcher for the same checkout exited while the original stack continued serving |
| Restart and shutdown | Relaunched against existing state and reran the live browser suite. The stop command released ports 3100, 8180 and 55432 |
| Interface review | Inspected the rendered desktop landing page. Browser tests also checked mobile overflow, interactive labels, navigation and saved theme behavior |

**A Windows-specific lesson.** Oracle's PATH entry can launch a separate JVM. An initial shutdown check found port 8180 still occupied after its parent had exited. The launcher now resolves the actual Java runtime executable before starting Spring. The repeated shutdown check found all three ports free.

**Scope.** This is a single-user, loopback development release. The platform diagram is authored from the current runtime. Database credentials and health checks work, and the repository inventory is empty. Workspace authorization, repository import, analysis, search and AI are future milestones. Mobile coverage uses browser emulation. The GitHub Actions workflow is checked in for a future remote run. Verification recorded here was performed locally.

**Study and practice.** Follow the Refresh request in [LEARNING.md](LEARNING.md), complete the outage prediction exercise, then compare the current runtime with the planned workspace data model in [ARCHITECTURE.md](ARCHITECTURE.md).

**Git checkpoint.** The milestone commit is titled `feat: establish verified DevBrain AI workbench foundation`. Use `git log -1 --oneline` on this checkout to inspect the release.
