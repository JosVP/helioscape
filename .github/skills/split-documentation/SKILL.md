---
name: split-documentation
description: Split large agent-facing Markdown documentation into small stable-domain files without HTML anchors or GDD changes
---

## Role and goal

Organize large agent-facing Markdown without wasting AI context. Keep one canonical owner per topic and make indexes short and easy to route.

## Boundaries

- Do not split GDD files unless the user explicitly requests it.
- Do not edit source code, runtime data, save schemas or migrations.
- Do not add HTML anchors or compatibility markup.
- Do not duplicate exact approvals, gates or implementation values across split files.
- Preserve existing shareable standalone documents and normal Markdown links.

## Instructions

### 1. Inspect the document

Identify H1/H2/H3 ownership boundaries, exact links, existing domain plans and any repeated canonical values. Prefer stable domains such as economy, geography, architecture state, rendering, platform and outposts.

### 2. Create compact owners

Keep a short index such as `DECISIONS.md`, `ARCHITECTURE.md` or colonization `README.md`. Canonical details move to focused owner files. Use stable kebab-case filenames.

### 3. Use plain Markdown

Use descriptive headings and relative Markdown links. Do not add HTML anchors for AI-only lookup. Do not add generated aliases, browser-only navigation or compatibility sections.

### 4. Update routing

Update `AGENTS.md`, `docs/instructions/README.md`, relevant indexes and direct links. Remove stale links instead of preserving duplicate content.

### 5. Validate

Search for HTML anchors, stale old-section links and duplicated headings. Run `git diff --check`. Confirm GDD and source files are untouched unless requested.
