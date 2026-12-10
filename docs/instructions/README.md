# Agent context — what loads automatically

This doc describes what Cursor Agent (and Copilot agents) receive on every prompt vs. what to read on demand.

## Always in context (every prompt)

| File | How |
|------|-----|
| `AGENTS.md` | Cursor workspace rule (repo root) |
| `docs/CODE_MAP.md` | Cursor rule `.cursor/rules/code-map.mdc` (`alwaysApply: true`) |

`docs/CODE_MAP.md` is a short router. Load the relevant `docs/code-map/*.md` file on demand.

You do **not** need to `@`-mention or keep these open in editor tabs.

## Read on demand (not auto-loaded)

| File | When |
|------|------|
| `docs/agents/architecture/` | Deep architecture: state/loop, rendering/events, data/save/routing, styles/platform and Mercury |
| `docs/agents/decisions/README.md` | Decision category routing; read only the relevant category |
| `docs/agents/TODO.md` | Before implementing deferred work |
| `docs/GDD/` | Feature design intent and narrator voice |

Individual build prompts in `docs/agents/prompts/` may still say "read ARCHITECTURE.md" for a specific file — that means on-demand for that task, not session-wide context.

## Keeping backlog context small

- [TODO](../agents/TODO.md) contains unfinished implementation only. Delete completed items; do not
	append completion reports, copied decisions or a completed archive.
- [Decision index](../agents/DECISIONS.md) groups open questions and approved-record links by category.
	Approved does not mean implemented; exact decisions stay in their owning records.
- Keep tests, history and implementation detail in the existing plan/handoff or Git history. Read only
	the plan/decision category needed for the current task, not every linked document.

## Maintaining CODE_MAP

1. Edit the smallest relevant file in `docs/code-map/` for feature-level responsibility changes.
2. Edit `docs/CODE_MAP.md` only when the routing structure changes.
3. Keep `.cursor/rules/code-map.mdc` as tiny pointer rule only. Do not duplicate code-map content there.

`AGENTS.md` requires keeping the code-map set current when adding public functions, signals, services, or files.

## Copilot Chat

Copilot does not auto-load project rules. Attach `AGENTS.md` manually, or rely on `.github/copilot-instructions.md` (loaded as repo instructions). `docs/CODE_MAP.md` is **not** in Copilot's default context — attach it when scoping unfamiliar areas.

## Splitting documentation

Use domain split files for `DECISIONS.md`, `ARCHITECTURE.md`, implementation programmes and other agent-owned indexes. Keep canonical values in one owner and make indexes short. Prefer normal H1/H2 headings plus relative Markdown links. Do not add HTML anchors or browser-specific compatibility markup. Keep GDD files standalone and unsplit unless a future user request explicitly changes that policy.
