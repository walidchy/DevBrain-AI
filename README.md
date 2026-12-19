# DevBrain AI

DevBrain AI is a local-first engineering workbench for exploring Git repositories. It indexes a working tree without running its code and lets developers inspect source structure, search for evidence, and ask repository-specific questions using local models.

![DevBrain AI repository assistant answering a question about the Orbit Ledger sample](docs/screenshots/devbrain-ai.png)

[Start on Windows](#getting-started) · [Try a first scan](#first-scan) · [Run the tests](docs/development.md) · [Supported features](docs/status.md)

## Open the public demo

Switch from **Source** to **Evidence** in Orbit Ledger. Compare the package list with `package.json`, then select **Storage** in the runtime diagram. These panels use the bundled example and work without importing a repository.

![Evidence in the Orbit Ledger demo](docs/screenshots/evidence.webp)

## Key features

- Import local Git working trees, refresh their indexes, and inspect scan changes and recent commits.
- Browse line-numbered source and jump to Python, JavaScript and TypeScript symbols extracted from syntax trees. Resume a failed symbol lookup with **Retry symbol search**.
- Follow direct file dependencies to their import declarations.
- Search indexed source with PostgreSQL full-text search. Return from the source viewer to the same result and filters.
- Ask the Ollama assistant questions using keyword and optional semantic retrieval. Model-cited ranges link to the source viewer.
- Review function-size findings, export editable Markdown documentation and keep repository-scoped improvement tasks.

## Tech stack

Next.js, React, TypeScript and Tailwind CSS power the interface. Spring Boot, JDBC and PostgreSQL manage the catalog and background scans. Syntax extraction uses the Python AST and TypeScript compiler. The optional Ollama assistant stores embeddings in PostgreSQL JSONB and ranks them with exact cosine similarity in Java. JUnit, Python unittest, Node.js tests and Playwright verify the workbench.

## Architecture

```mermaid
flowchart LR
    Browser["Browser"] --> Web["Next.js · UI and same-origin API"]
    Web --> API["Spring Boot · access, catalog and scan worker"]
    API --> DB[("PostgreSQL · indexes, vectors and conversations")]
    API --> Repo["Local Git working tree · read-only"]
    API --> Parsers["Python AST and TypeScript compiler"]
    API --> Ollama["Optional Ollama · chat and embeddings"]
```

[Architecture and design decisions](ARCHITECTURE.md) · [AI implementation](docs/ai.md) · [Security boundaries](docs/security.md)

## Getting started

On Windows 11, install Git, Node.js 22.12+ with npm, JDK 21+, Python 3.13 and native PostgreSQL 18. Add the tools to PATH and open a fresh PowerShell window.

```powershell
git clone https://github.com/walidchy/DevBrain-AI.git
cd DevBrain-AI
.\Setup-DevBrainAI.bat
.\Start-DevBrainAI.bat
```

Setup builds the backend and frontend. The launcher initializes a local PostgreSQL cluster, starts the services on loopback and opens a private browser sign-in link. Keep the launcher open while you work. Use **Import repository** to register a folder, or run `.\scripts\New-DevBrainSample.ps1` and import the path it prints.

## First scan

1. Use the private sign-in link opened by the launcher. If the tab closes, follow [the sign-in recovery steps](docs/windows.md#first-run).
2. Choose a small local Git working tree you own. Enter its absolute folder path when importing. A GitHub URL will not work here.
3. After indexing finishes, search for a function from the project and open a result. Check the file path and line number against the original source.

Browsing and keyword search work without a model. For the optional assistant, install and start Ollama and pull the chat model. Pull the embedding model to enable semantic retrieval, then run **Index knowledge** in the repository’s Assistant tab after its first scan.

```powershell
ollama pull qwen2.5-coder:1.5b
ollama pull qwen3-embedding:0.6b
```

[Windows setup and troubleshooting](docs/windows.md) · [Development and testing](docs/development.md)

## Check the public interface

From `frontend/`, run `npm ci`, `npm run build` and `npm run test:e2e -- tests/workbench.spec.ts tests/design.spec.ts`. Install Playwright Chromium first or set `PLAYWRIGHT_CHANNEL=chrome` for installed Chrome. The public journeys cover desktop and mobile. Tests marked live require the local services.

[Runtime diagram](https://walidchyboub.com/projects/devbrain-ai/#screen/4)

## Project status

Working single-owner release for local Windows use. Analysis is limited to the supported languages and direct imports. Interactive dependency graphs, remote repository imports and multi-user deployment remain planned. Retrieval and answer quality still need evaluation against a labeled dataset.

[Verification log](PROGRESS.md) · [Release status](docs/status.md) · [Roadmap](ROADMAP.md) · [Learning journal](LEARNING.md)

## Author

Walid Chyboub · [Portfolio](https://walidchyboub.com) · [GitHub](https://github.com/walidchy)
