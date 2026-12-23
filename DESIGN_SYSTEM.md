# DevBrain AI product design system

DevBrain is an inspection tool for a single local catalog. Start each screen with the object being inspected, the evidence available for it, and the next meaningful action. A destination belongs in navigation only when it works.

## Identity and tokens

The **split trace** mark uses a shared vertical stem and two stepped paths. It can stand alone in a narrow rail or sit beside the DevBrain AI wordmark. Self-hosted assets in `frontend/public/brand` include the monochrome mark, two wordmarks and the loading mark. The favicon includes its own graphite ground. Keep the symbol at least 18 px tall, with clear space equal to one stem width.

The source of truth is [tokens.css](frontend/src/app/styles/tokens.css). `base.css` holds controls, cards and feedback, `site.css` the public pages, `shell.css` the workspace shell and `repository.css` the views of one repository. Surface roles range from page background through panel, surface and raised. Text uses ink, muted and quiet roles. CSS `light-dark()` resolves each role using the system scheme or the chosen theme. No repository-controlled value becomes a CSS token.

Two colors carry meaning across the product:

- **Blue is action.** Primary commands, selected controls, links and keyboard focus.
- **Cyan is evidence.** A verified line range, a citation, a path that proves a technology and the edge that is being traced. It uses the `--trace` role and never marks a command.

Success, warning and failure use separate colors alongside status text. The three largest source languages of a repository take `--chart-1` to `--chart-3`. Other source and configuration share two neutral tones, so a map or a bar never needs more hues than a reader can tell apart. Source code uses the `--code-*` roles.

| Role | Application |
| --- | --- |
| Geist, self-hosted Latin variable font | Interface, headings and prose. The public title scales to 88 px and application titles to 34 px. |
| JetBrains Mono, self-hosted Latin regular weight | Source, hashes, branches, keyboard hints and compact metadata. Other scripts fall back to installed fonts. |
| 4, 8, 12, 16, 24, 32, 48 px | Space within controls, between related controls, section padding and page transitions. |
| 6 px control corners, 10 px cards, 1 px separators | Inputs and short operations use the small corner. A card holds one subject with a heading row. Rows inside it share one boundary. |
| 36 px base control | Increase touch targets in narrow layouts. Keep text and meaningful icons visible when space is limited. |
| 150–200 ms, ease-out | Selection, opening a panel, and changes in sidebar width. The opening mark and the pulse along a trace are the only longer movements. Reduced-motion preferences stop all of them. |

**Traces.** The mark is a stem with stepped paths, and the product repeats that shape. `Traces` draws orthogonal lines with rounded corners from every importing file to the open file and from there to what it imports. The lines are decoration: the same edges stay in two labelled lists, and the lines disappear when the lists stack on a narrow screen. The status page shows a trace that breaks before it reaches its file.

## Composition and navigation

Public pages present product use, architecture, operating instructions and roadmap. The homepage demo uses a recorded scan of [Orbit Ledger](samples/orbit-ledger), the sample repository that ships with the project. Every number, edge and finding on the page comes from `demo.json`. The live browser suite scans a fresh copy of the sample and fails when an answer differs from the recording. Its screenshot comes from a browser session with the same sample.

The opening mark appears once per browser session and never delays the page behind it.

The application has a shared rail and command bar. Workspace-level destinations stay in the rail, followed by the six most recently indexed repositories with their scan state. Repository tabs contain local views and scroll sideways on a phone. The repository selector operates on registered entries, and the workspace selector describes the one supported local workspace. Ctrl/Cmd+K searches destinations and authorized repository names. Notifications show observed indexing activity. Account actions lock the browser session. At the tablet breakpoint the rail becomes a navigation drawer. Breadcrumbs retain location even when the rail is collapsed.

Workspace destinations use page routes for the breadcrumb and active navigation state. The shell redirects older dashboard-section bookmarks to their corresponding pages. Navigation from the mobile drawer closes it when the user follows the link in the same tab.

The Overview and repository selector send local import requests to the Repositories page. That page owns the form and focuses the directory input after the dialog opens.

## Controls, forms and data

- Use one primary command per task area. A text link navigates. A button changes state or submits a command.
- Use Lucide at 16 px and a consistent stroke. A repository, branch, commit, directory, source file, symbol, dependency, search, assistant, shield, setting and action each have distinct semantics. Symbol navigation uses Braces and FunctionSquare; reserve MessagesSquare for an available assistant. Use official technology marks only with verified reuse terms. Today the stack uses evidence labels and file-type glyphs.
- `Dialog` uses the browser modal top layer, Escape, focus containment and restoration. Use `data-dialog-initial-focus` on the first input or safe action. When a drawer changes into a different dialog, its new title triggers the same focus rule. Short registration and removal tasks fit a dialog. A drawer provides navigation and activity context. Cover submit, validation, cancellation, retry and dirty dismissal. Clear access-key drafts when the account dialog closes.
- `CatalogTable` provides named row links, search, status filter, sorting and pagination. Collapse secondary columns on phones. Repository settings own archival and removal. Confirm removal with the name and impact. Future bulk operations need explicit selection, count, server authorization and a review of irreversible effects.
- `RepoOverview` pairs a repository map and a language distribution with counts, evidence, structure and history. A derived statistic must identify its source. Do not substitute a score for missing analysis.
- `RepositoryMap` draws each indexed file as a block in its top-level folder. The area follows the square root of the line count, so a long file does not hide the small ones. The drawing has one text alternative with the totals. A pointer opens a file from it, and the Explorer tree offers the same files to the keyboard.
- `Measure` shows one finding with its number on a scale that ends at twice the limit. The limit is marked on the bar and written beside it.
- `SourceExplorer` opens on demand. Directory expansion, BFS level expansion, language glyphs, searchable paths, breadcrumb filtering, adjustable tree width, line numbers, copying and a collapsible information panel support inspection. The tree opens the folders of the file that is shown. `highlightLines` colors source from a token tree and React prints it as text, so repository content never reaches an HTML parser. The miniature beside the code repeats the file for a pointer and is hidden from assistive technology. The code surface scrolls independently. Phones stack the tree and viewer. Alt+S focuses symbol search. Outline entries carry their depth and line span. Selecting an entry focuses the first verified line and marks the range with an accent rail and tint. File information contains the line jump and explicit copy controls for path and hash-bound citation. Dependency views label evidence, link back to the verified source and stack incoming and outgoing lists on phones.
- Empty, filtered, locked, unavailable, indexing and failure states each say what happened and provide a relevant action. Status text remains readable without color. Use the branded status page for route failures. Keep technical diagnostics in private logs.

## Engineering views

An unavailable symbol lookup keeps the typed query and offers a retry. Retrying returns keyboard focus to the symbol field.

Search and quality results use compact actionable rows with path, language or line evidence. Quality findings carry their measured counts. Documentation drafts pair a text area with a preview that prints headings, lists and tables as React elements, and offer an explicit file download. Improvement tasks sit on a board with one column per status and use the shared editor dialog with separate deletion review. A dependency view starts from the largest parsed files, so it is never an empty panel.

Source search stacks its controls at phone widths. Returning from Explorer keeps the search fields and results and restores focus to the opened result when its file hash still matches. A stale result stays visible with its status. A failed search offers a retry using the submitted filters.

An answer prints paragraphs, lists, inline code and fenced code. A marker such as [E1] becomes a link only when the backend confirmed that citation and the file hash still fits. The assistant composer keeps the draft after a failed send. Conversation switching pauses while a send or deletion is in progress. A delete confirmation focuses the safe action with `data-dialog-initial-focus`, and Escape restores focus to its trigger.

## Future interaction contracts

**Dependency graph.** The shipped view covers one file and its direct neighbors. A wider graph has these requirements. Enter with a repository, revision and bounded subgraph. Provide pan, zoom, fit, search, filters and fullscreen through labeled controls. Selecting a node highlights its immediate incoming and outgoing edges and opens file evidence in a details panel. Differentiate file, symbol and unresolved external nodes by shape and text. Label edge direction and relation. Add a minimap only when the visible subgraph occupies a small fraction of the canvas. Provide a keyboard-accessible relationships list. No graph analysis is shipped in this release.

**Code assistant.** The current repository assistant separates generated prose, model-cited source locations and retrieved-but-not-necessarily-cited passages. Do not label a citation as proof that its passage supports a claim; show an uncited/unverified state and disable links when the current file hash differs. The repository sidebar displays embedding progress and provides a repeatable batch-index action with visible loading and error states. Keep source text inert, open locations only in the read-only viewer, and preserve local-only provider mediation. Streaming, cancellation and claim-level support verification are not implemented.

## Security, accessibility and acceptance

The server decides whether a repository, file or mutation is authorized. The browser holds an HttpOnly SameSite cookie. Only display authorized file content as text. Never pass repository HTML to an HTML parser or rendering API. Only the platform-owned theme initialization script is inlined. Keep private URLs, cookies, source bytes and absolute paths out of public errors and screenshots. Restrict connection, frame, base, object, font, image and form destinations. A strict script nonce/hash policy needs separate validation with Next.js hydration.

For each substantial UI change, use the production build, inspect the actual routes, test both color schemes and verify widths of 320, 375, 390, 768, 1024, 1280, 1440 and 1920 px. Check navigation, keyboard focus, modal dismissal and restoration, no page-level horizontal overflow, tooltips, meaningful labels and recovery paths. Run automated accessibility checks and review results manually. Use only synthetic fixture source for published visual evidence. Compare cold loads with the same browser, route, cache state and measurement method. Record limitations alongside the results in PROGRESS.md.

## Reference study

The product shell uses compact task navigation and contextual evidence. Linear's public product example and GitHub's task groupings informed that organization. [Linear](https://linear.app/) · [GitHub](https://github.com/)

The palette exposes keyboard shortcuts and keeps operations discoverable from the current context. Raycast foregrounds keyboard workflows, while Vercel separates product and documentation entry points. [Raycast](https://www.raycast.com/) · [Vercel](https://vercel.com/)

The homepage moves from one working feature to a concrete technical explanation. Supabase's module descriptions and Stripe's product-to-documentation structure informed this progression. [Supabase](https://supabase.com/) · [Stripe](https://stripe.com/)
