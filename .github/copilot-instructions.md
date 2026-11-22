# Helioscape — Copilot Orientation

Helioscape is a **peaceful, frontend-only Angular game** about terraforming the solar system.
There is **no backend**. All state lives in Angular signals; all content lives in JSON files.

> Before doing anything, read the canonical references:
>
> - **`AGENTS.md`** (repo root) — coding standards, what to never do, the agent workflow, asset policy.
> - **`docs/CODE_MAP.md`** — file index, service APIs, dependencies. Always in Cursor context; attach in Copilot when scoping work.
> - **`docs/agents/ARCHITECTURE.md`** — on demand: canvas/Three.js rules, signal hierarchy, design tokens, Tauri integration.
> - **`docs/GDD/`** — what the game _is_. `main-gdd.md` first. (Ignore `dlc.md` / `dlc-2.md`.)
> - **`docs/agents/PROMPTS.md`** + **`PROMPTS-pt2.md`** — the ordered build sequence (Block 0→17).
> - **`docs/instructions/README.md`** — what loads automatically vs. on demand.

## How we work (agent workflow)

Features are built by a small team of specialised agents that hand off to each other. The user
usually pastes a build prompt (often a block from `PROMPTS.md`). Pick the right agent to start:

| Stage           | Agent              | What it does                                                                                                                                          |
| --------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Understand   | `analyst`          | Reads the prompt + repo + GDD + prompt sequence. Flags gaps/contradictions. Scopes the work (what to build now vs. what a _later_ prompt will build). |
| 2. Plan         | `lead-developer`   | Turns the analysis into a concrete, file-by-file technical plan.                                                                                      |
| 3. Build        | `developer`        | Implements the plan (Angular, services, Three.js orrery, Mercury canvas, JSON data).                                                                  |
| 3b. Polish      | `ui-ux-specialist` | Styling, layout, tokens, animations/transitions, accessibility, visual consistency.                                                                   |
| 4. Review       | `reviewer`         | Finds bugs and inconsistencies; hands fixes back to the developer.                                                                                    |
| 4b. Stress-test | `tester`           | Edge cases, error/performance/leak scenarios, Vitest specs.                                                                                           |

Agents live in `.github/agents/`. Their reusable procedures live in `.github/skills/`.

## Product policy — always apply

- Native-game interaction, not website interaction: block browser zoom, page-wide selection, mouse
    text selection, native context menus and dragging across title/game/settings. Keep editing only in
    genuine text fields. Game camera zoom and Settings scaling are separate. Normally right-click
    acts as one left-click; `DebugService.enableRightClick()` explicitly permits native right-click
    without a synthetic click. Debug still does not exempt zoom or page-selection suppression.
- Final-ish gameplay, correctness, controls and visual polish come before comprehensive accessibility.
    Defer broad a11y expansion to the later dedicated pass; preserve working basics and fix unusable UI.
- Canonical detail: `AGENTS.md` → **Product interaction and current priorities**. Do not override this
    policy with general web-accessibility advice or UI-agent defaults.

## Validation workflow — minimize approval friction

- Follow `AGENTS.md` → **Validation workflow and command approvals**.
- Prefer built-in browser interaction/screenshots and existing tasks. No ad-hoc TEMP browser scripts,
    external Playwright harnesses or audit log/text files for routine checks.
- Run one direct build/test command at a time with visible output; no chained validation scripts,
    log redirection/readback, environment wrappers or `Tee-Object`.
- If browser tools are unavailable, report the limitation; don't recreate an external harness.
    VS Code controls approvals; never bypass or promise to eliminate them.

## Non-negotiables (full detail in `AGENTS.md`)

- Standalone components, **signals only**, `@if`/`@for`, `inject()`, `input()`/`output()`, OnPush.
- No game logic in components. State only in `GameStateService`. Timers only in `GameLoopService`.
- Clean up everything on destroy (RAF, subscriptions, listeners, Three.js disposal).
- All game content comes from JSON in `src/data/` — never hardcode content in TypeScript.
- Tauri APIs only from `SaveService` / `SettingsService`, always guarded for browser-dev fallback.
- Save/load uses exact current `SerializedGameState`; never add versions, migrations, legacy aliases,
  or missing-field defaults for older development saves.

## Placeholder assets (important)

When a prompt needs a **visual asset** (planet texture, vignette, culture-event portrait, tech/UI
icon, Mercury building sprite), do **not** block — generate a **simple, correctly-sized placeholder
SVG** made of basic shapes that the user can swap later. See the `create-placeholder-svg` skill.
AI-generated visuals go under `public/assets/ai/<category>/...`; final human-made visuals go under `public/assets/human/<category>/...`.

When a prompt needs a **sound effect**, generate a **short, basic placeholder audio file** (a brief
synthesised tone, correct category/length) so it can be swapped later. See `create-placeholder-audio`.
AI-generated audio goes under `public/assets/ai/audio/...`; human audio goes under `public/assets/human/audio/...`.

Placeholders must be obvious placeholders, live in the path the code expects, and never halt a feature.
