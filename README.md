# DevBrain AI

DevBrain AI is a local-first engineering workbench for exploring Git repositories. It indexes a working tree without running its code and lets developers inspect source structure, search for evidence, and ask repository-specific questions using local models.

![The overview of the Orbit Ledger sample: a map of its 41 files, its languages and the evidence for its technologies](docs/screenshots/overview.webp)

[Start on Windows](#getting-started) · [Try a first scan](#first-scan) · [Run the tests](docs/development.md) · [Supported features](docs/status.md)

## Open the public demo

The homepage carries a recorded scan of [Orbit Ledger](samples/orbit-ledger), a small telemetry project that ships with this repository. Select `report.ts` and follow a line to a file that it imports. Switch from **Source** to **Evidence** to see which manifest proves each technology. Everything on the page works without importing a repository.

![The homepage with report.ts, the files around it and its five import lines](docs/screenshots/home.webp)

## Look around the workspace

| | |
| --- | --- |
| ![The outline of session.ts beside the marked lines of authenticate](docs/screenshots/explorer.webp) | ![report.ts between the three files that import it and the five files it imports](docs/screenshots/dependencies.webp) |
| **Explorer.** An outline of the file, the exact lines of a definition and a miniature of the whole file. | **Dependencies.** Each edge names what crosses it and opens the line that declares it. |
| ![An answer of the local model with a link to the lines it cites](docs/screenshots/assistant.webp) | ![Five improvement tasks on a board with three columns](docs/screenshots/tasks.webp) |
| **Assistant.** A local model answers from retrieved source and links the lines it cites. | **Improvements.** Notes about what to change, kept beside the code they are about. |

## Key features

- Import local Git working trees, refresh their indexes, and inspect scan changes and recent commits.
- See a repository as a map of its files, grouped by folder and colored by language.
- Browse highlighted, line-numbered source and jump to Python, JavaScript and TypeScript symbols extracted from syntax trees. Resume a failed symbol lookup with **Retry symbol search**.
- Follow direct file dependencies in both directions, down to their import declarations.
- Search indexed source with PostgreSQL full-text search. Return from the source viewer to the same result and filters.
- Ask the Ollama assistant questions using keyword and optional semantic retrieval. Model-cited ranges link to the source viewer.
- Review function-size findings, export editable Markdown documentation with a live preview and keep improvement tasks on a board.
- Work in a light or a dark theme, on a desktop or a phone.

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

Setup builds the backend and frontend. The launcher initializes a local PostgreSQL cluster, starts the services on loopback and opens a private browser sign-in link. Keep the launcher open while you work. Use **Import repository** to register a folder, or run `.\scripts\New-DevBrainSample.ps1` and import the path it prints. The script copies Orbit Ledger into a new Git working tree with ten commits.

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

Two checks keep the pictures and the claims honest. `tests/sample.spec.ts` scans a fresh copy of Orbit Ledger and compares every number on the homepage with the answer of the running backend. The [Ask the assistant](.github/workflows/assistant.yml) workflow installs Ollama, indexes the sample and asks a real model two questions.

[Dependency view in the portfolio](https://walidchyboub.com/projects/devbrain-ai/#screen/3)

## Project status

Working single-owner release for local Windows use. Analysis is limited to the supported languages and direct imports. Interactive dependency graphs, remote repository imports and multi-user deployment remain planned. Retrieval and answer quality still need evaluation against a labeled dataset.

[Verification log](PROGRESS.md) · [Release status](docs/status.md) · [Roadmap](ROADMAP.md) · [Learning journal](LEARNING.md)

## Author

Walid Chyboub · [Portfolio](https://walidchyboub.com) · [GitHub](https://github.com/walidchy)
