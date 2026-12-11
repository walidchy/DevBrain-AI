# Windows local operation

Install the prerequisites in [README.md](../README.md), run `Setup-DevBrainAI.bat`, then run `Start-DevBrainAI.bat`. Setup builds the Java and Next.js applications without starting services. The launcher supervises loopback listeners, applies migrations and opens the workspace sign-in link. For unattended local tests use `scripts\Start-DevBrainAI.ps1 -NoBrowser`. For an orderly shutdown use Ctrl+C in the launcher or pass `-Stop`.

The state directory under LocalAppData contains persistent database files and owner-only credentials. Keep the same checkout location to reuse that state. Close the running launcher before rebuilding the Java jar. For Linux verification, the GitHub Actions workflow uses an ephemeral PostgreSQL container.

The release targets one local Windows owner. Public deployment needs a separately validated production setup, including HTTPS and tenant isolation.
