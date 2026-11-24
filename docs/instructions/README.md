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
| `docs/agents/ARCHITECTURE.md` | Deep architecture: signal hierarchy, canvas/Three.js rules, design tokens, Tauri integration |
| `docs/agents/TODO.md` | Before implementing deferred work |
| `docs/agents/DECISIONS.md` | Only the relevant category when approval status or a design question matters; follow links for exact records |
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
