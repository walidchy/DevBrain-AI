# Product design review

The [original capture sets](https://github.com/walidchy/DevBrain-AI/tree/5ac444904898d45ce69244bb8b962920696916be/docs/design-review) remain in Git history.

Reviewed the production application in Microsoft Edge on Windows 11 on December 6, 2026. The comparison starts at the local repository-intelligence checkpoint `6eba509`. Orbit Ledger is a disposable Git project with real index records. All published source previews use that fixture. Screenshot redactions cover local filesystem locations and unrelated catalog entries.

## What changed in the browser

| Before | Design decision | Paired captures |
| --- | --- | --- |
| The landing page gave the platform diagram more prominence than the work a developer could perform. | Put a working file-and-evidence demo beside the product introduction. A real explorer capture and selectable runtime diagram explain the workflow below it. | [Before](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/before/home-1440.png) · [After](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/home-1440.png) |
| The workspace stacked the repository list and runtime probes. Repeated containers made it hard to find the next action. | Lead with the searchable repository table, then show recent indexing activity and runtime health. The locked state provides an explicit sign-in path. | [Before](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/before/workspace-1440.png) · [After](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/workspace-1440.png) · [Locked](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/workspace-locked-375.png) |
| Registration pushed the catalog down. Repository navigation lost the workspace context. | Put registration in a focused dialog. Keep the workspace rail and breadcrumb across repository tabs. On a phone the rail becomes a drawer. | [Earlier registration](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/before/import-375.png) · [Current registration](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/import-375.png) · [Repository](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/repository-1440.png) |
| Summary panels repeated the same visual weight. Tree navigation and file evidence competed for limited space. | Group language, manifest and Git evidence individually. Give the file tree and source their own controls and scroll surfaces. | [Earlier explorer](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/before/explorer-1440.png) · [First review](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/pass-one/explorer-1440.png) · [Final explorer](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/explorer-1440.png) · [Phone](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/explorer-375.png) |
| The roadmap and working features had different navigation conventions. | Use consistent public navigation and provide a short operating guide. Label upcoming milestones as planned. | [Earlier roadmap](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/before/roadmap-375.png) · [Current roadmap](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/roadmap-375.png) · [Guide](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/after/guide-1440.png) |

All capture sets include desktop dark at 1440 px and phone light at 375 px. The final set includes scan history, settings, the guide and a missing route. The references, original geometric mark, typography and interaction conventions are recorded in the [design system](../DESIGN_SYSTEM.md).

## Verification and refinements

- The first review identified two source scroll regions that keyboard users could not focus and a language-distribution label without a semantic role. Both scroll regions now receive focus and expose a name. The distribution announces its counts. The second review covered the revised pages in both themes.
- The layout audit visited 11 surfaces at 320, 375, 390, 768, 1024, 1280, 1440 and 1920 px in both themes. All 176 measurements fit the viewport. The 44 axe checks at 320 and 1440 px returned zero violations for the selected WCAG A/AA rules. An emulated phone and a desktop browser cannot establish full WCAG conformance or physical-device compatibility.
- Keyboard walkthroughs covered skip navigation, sidebar collapse and expansion, palette arrow-key selection and activation, drawer tabbing, Escape, focus restoration, notifications and account lock. The desktop and phone test projects also exercised demo controls, saved theme, failure recovery, import, file preview, refresh, archive, restore and removal.
- All 14 Playwright cases and 10 JUnit cases passed. The Next.js production build and TypeScript check passed. npm audit reported zero known vulnerabilities at verification time. The live fixture exercised invalid authorization, rejected cross-origin requests, HttpOnly and SameSite cookie properties and inert display of markup-like file contents. Its working tree survived catalog removal.

## Measured cost

Three fresh Edge contexts per route loaded the local production server. The measurements use encoded JavaScript and font bytes from Resource Timing, plus the navigation load event. Each sample allowed fonts and initial requests to settle. These are local measurements with no network or CPU throttling.

| Route | JavaScript before → after | Fonts before → after | Requests before → after | Median load before → after |
| --- | ---: | ---: | ---: | ---: |
| Homepage | 157,167 → 155,200 B | 51,640 → 50,568 B | 19 → 14 | 261 → 285 ms |
| Locked workspace | 157,167 → 161,122 B | 51,640 → 50,568 B | 21 → 18 | 260 → 305 ms |

The workspace shell adds about 4 KB of JavaScript. Both routes made fewer requests. Load times varied, including a 1,088 ms first homepage sample after startup. These three-run medians alone cannot establish a speed improvement. The explorer loads on demand, the product image is WebP, and both typefaces are bundled locally.

## Reproduce

Build and start the application using the [installation instructions](windows.md). Run the live Playwright suite. To repeat the geometry and axe checks, register a disposable repository named Orbit Ledger that contains a file named `telemetry.ts`, then run the following in `frontend` with its repository ID and the launcher's private link file set locally.

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
$env:DEVBRAIN_TEST_LINK_FILE = '<path to workspace-link.txt>'
$env:DEVBRAIN_REVIEW_REPO = '<fixture repository ID>'
node scripts/review-layout.mjs
```

The complete design change inventory is in the [historical inventory](https://github.com/walidchy/DevBrain-AI/blob/5ac444904898d45ce69244bb8b962920696916be/docs/design-review/files.txt). The repository-intelligence implementation has its own inventory in `git show --name-status 6eba509`.
