# Agent context — what loads automatically

This doc describes what Cursor Agent (and Copilot agents) receive on every prompt vs. what to read on demand.

## Always in context (every prompt)

| File | How |
|------|-----|
| `AGENTS.md` | Cursor workspace rule (repo root) |
| `docs/CODE_MAP.md` | Cursor rule `.cursor/rules/code-map.mdc` (`alwaysApply: true`) |

You do **not** need to `@`-mention or keep these open in editor tabs.

## Read on demand (not auto-loaded)

| File | When |
|------|------|
| `docs/agents/ARCHITECTURE.md` | Deep architecture: signal hierarchy, canvas/Three.js rules, design tokens, Tauri integration |
| `docs/agents/TODO.md` | Before implementing deferred work |
| `docs/GDD/` | Feature design intent and narrator voice |

Individual build prompts in `docs/agents/prompts/` may still say "read ARCHITECTURE.md" for a specific file — that means on-demand for that task, not session-wide context.

## Maintaining CODE_MAP

1. Edit `docs/CODE_MAP.md` (canonical source).
2. Sync the body into `.cursor/rules/code-map.mdc` (everything after the YAML frontmatter).

`AGENTS.md` requires keeping CODE_MAP current when adding public functions, signals, services, or files.

## Copilot Chat

Copilot does not auto-load project rules. Attach `AGENTS.md` manually, or rely on `.github/copilot-instructions.md` (loaded as repo instructions). `docs/CODE_MAP.md` is **not** in Copilot's default context — attach it when scoping unfamiliar areas.
