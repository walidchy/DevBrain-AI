# Design Audit

## Verified browser observations

The browser page at `127.0.0.1:3200/dashboard` confirmed:

- Locked state is visually clear and no repository names are shown.
- The private-link sign-in succeeds and replaces the locked view with the repository table.
- Three real repositories appear in the dashboard.
- Recent indexing activity appears with repository links.
- Runtime health shows API and database availability.
- The repository route opens a repository-specific workbench.

## Strengths

- Restrained developer-tool shell rather than a marketing dashboard.
- Consistent typography and Lucide icon usage.
- Compact repository table.
- Meaningful health and locked states.
- Theme toggle and responsive rail shell exist.
- Source views use a directory/explorer pattern.

## Defects and weaknesses

### DESIGN-001: Navigation contains hash-only fragments in older documentation/tests

- Severity: P1
- Status: fixed in shell with `/dashboard/repositories` and `/dashboard/health`
- Remaining risk: stale references and docs may still contain 3100 links or old fragments.

### DESIGN-002: Locked dashboard has no launcher-link copy action

- Severity: P2
- Actual: text asks the user to open the private link file.
- Recommendation: add a launcher-assisted “Open private link” action or copy key workflow only if key handling remains explicit.

### DESIGN-003: Local account dialog duplicates unlock UI

- Severity: P2
- Actual: unlock exists in both repository page and account dialog.
- Recommendation: one shared unlock dialog/component.

### DESIGN-004: Repository workbench tab density

- Severity: P2
- Actual: ten repository views in a nowrap tab row.
- Recommendation: responsive overflow/menu or grouped primary/secondary navigation.

### DESIGN-005: Assistant interface lacks Markdown and rich code blocks

- Severity: P2
- Actual: answer text is `<pre>` with generic font behavior.
- Recommendation: add allowlisted Markdown and syntax-highlighted code.

### DESIGN-006: Initial repository state can flash incorrectly

- Severity: P2
- Actual: the workbench independently loads repository and statistics.
- Recommendation: single repository-loading state and no partial “awaiting index” while metadata exists.

## Accessibility status

No formal compliance claim is made. Existing project Playwright/Axe tests cover public and locked states, but the browser binary was initially missing and the audit did not complete the full suite after installation.

Required manual checks remain:

- 320, 375, 390, 768, 1024, 1280, 1440 and 1920 px.
- Tab order and focus restoration for every dialog.
- Assistant message reading order.
- Citation keyboard operation.
- Mobile repository tab overflow.
- Reduced motion.
