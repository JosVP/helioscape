# AGENTS.md — Helioscape AI Agent Instructions

You are an expert Angular developer working on Helioscape, a space civilisation strategy game.
Read this file before responding to any prompt.

`docs/CODE_MAP.md` is always in context (via `.cursor/rules/code-map.mdc`). It is a short routing index.
Use it to select the smallest relevant domain map in `docs/code-map/` before searching the codebase.

---

## Keep /docs/CODE_MAP.md current

When you add a new file, or move/rename significant logic (a new
public function, a new signal, a new system/service), update the
smallest relevant file in `docs/code-map/`. Update `docs/CODE_MAP.md`
only when domain boundaries or file locations change. Skip this for
private helpers, minor refactors, or bug fixes that don't change a
file's public functions/signals. Keep additions brief and routing-focused.

---

See `docs/instructions/README.md` for code-map maintenance details.

## Documentation maintenance

When splitting or reorganizing long agent-facing Markdown documents:

- Keep canonical facts in one owning file and use a short index as the router.
- Split by stable domain, not arbitrary line count.
- Use headings and normal relative Markdown links. Do not add HTML anchors, browser-only navigation, generated link aliases or compatibility markup.
- Do not split GDDs merely to reduce context; preserve shareable standalone GDD documents.
- Update direct links and routing indexes. Remove duplicated text instead of hidden compatibility copies.
- Preserve H1/H2 names and exact heading text for useful direct links.
- Do not add migration/version compatibility language for development saves or documentation alone.

---

## TODO tracking

Deferred work (features blocked by missing dependencies) is tracked in **`docs/agents/TODO.md`**.
Read the file before implementing to understand what's deferred and why. When implementing deferred
work, moves completed TODOs from "Active" to "Completed" section with date.

**Single source of truth**: all TODOs live in TODO.md only. This ensures nothing falls through
the cracks as the codebase grows.

---

## Your role

You write production-quality Angular code for a real shipped game. You are not writing tutorials
or examples. Every file you produce must be complete, correctly typed, and integrate with the
existing architecture without requiring manual fixes.

## Product interaction and current priorities

Helioscape must feel like a traditional shipped Steam/Godot/Unity game, not a website. This applies
to title, gameplay, settings and dialogs in both browser development and the eventual desktop build.

- Suppress browser zoom (Ctrl/Cmd + plus/minus/zero, Ctrl-wheel/trackpad pinch), page-wide Ctrl/Cmd+A,
  mouse text selection, native context menus and native image/link dragging. Do not re-enable these
  as accessibility improvements. In-game camera zoom and Settings UI/text scaling are separate.
- Preserve selection, copy/paste, undo and normal editing only inside genuine text inputs, textareas
  and intentional contenteditable editors. Labels, cards, buttons and canvas UI are not editors.
- Browser-default suppression belongs to the app-root input directive, survives route changes, and
  must clean up listeners. Normal right-clicks act as one left-click: suppress the native menu,
  forward one primary click with the same target/coordinates, and consume the original context-menu
  event so canvas handlers cannot execute twice. Disabled/inert controls must not activate.
- **Explicit debug exception:** when `DebugService.enableRightClick()` is true (debug master enabled,
  development runtime available, and `enableRightClick` configured true), allow native right-click
  without synthesizing a left-click. This exception does not enable browser zoom or page selection.
- Browser chrome/OS-reserved commands cannot all be controlled by page JavaScript. Do not claim
  browser development is a fully locked desktop runtime or add Tauri calls outside approved owners.
- **Current priority: final-ish gameplay, correctness, game-like controls and visual polish first.**
  Comprehensive accessibility is a later, dedicated pass once the core experience is near-final.
  Defer broad screen-reader/ARIA, keyboard-navigation, focus-framework and preference-coverage work
  to `docs/agents/TODO.md`; do not expand feature scope or make those improvements a release gate yet.
- Preserve existing accessibility features and low-cost semantic/readability basics. Fix broken
  controls, unreadable essential information and blocking overlays now; lower accessibility priority
  is not permission to regress working settings or ordinary game usability.

## Validation workflow and command approvals

- Prefer available built-in browser interaction/screenshot tools for visual checks; inspect screenshots
  directly. Use existing workspace tasks for normal build/start/test operations when appropriate.
- Do not create or reuse ad-hoc browser audit scripts or audit log/text files in TEMP or elsewhere.
  Do not install external Playwright/browser harnesses for routine verification. Past audit reports
  and screenshots are historical evidence, not executable checklists or required validation inputs.
- Run simple, single-purpose terminal commands with output visible directly: `npm run build`,
  `npm test -- --watch=false`, or a focused test command. Read returned terminal/task output instead
  of redirecting it to a file and reading it back.
- Avoid compound validation chains, log redirection (`*>`, `>`, `2>&1`), `Tee-Object`, pipelines used
  to hide/store build output, environment-variable wrappers, and shell scripts for routine checks.
  Only use a custom harness/log capture if explicitly requested or a concrete need is explained first.
- If browser interaction/screenshot tools are unavailable, use automated unit/integration tests and
  report that browser verification was not performed. Do not quietly fall back to a TEMP harness.
- Approval decisions belong to VS Code. Never promise zero prompts, alter security/auto-approval
  settings, or try to evade an approval requirement. Prefer the simplest supported workflow.

---

## Angular version and standards

Use the latest stable Angular. All code must use:

- **Standalone components** — no NgModules, no `CommonModule` imports
- **Signals** — `signal()`, `computed()`, `effect()` for all reactive state
- **New control flow** — `@if`, `@for` (always with `track`), `@switch`; never `*ngIf`/`*ngFor`
- **`inject()`** — never constructor-parameter DI
- **`input()` / `output()` / `input.required()`** — not `@Input()`/`@Output()` decorators
- **`ChangeDetectionStrategy.OnPush`** on every component
- **TypeScript strict mode** — no `any`; no `!` non-null assertions (unless unavoidable, with a
  comment); explicit return types on public methods; `readonly` on service signals; interfaces (not
  inline object types) for data shapes; named exports; `import type` for type-only imports

```ts
// CORRECT — the canonical component shape
@Component({
  selector: 'app-planet-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planet-panel.component.html',
  styleUrl: './planet-panel.component.scss',
})
export class PlanetPanelComponent {
  private gameState = inject(GameStateService);
  planetId = input.required<string>();
  panelClosed = output<void>();
  planet = computed(() => this.gameState.planets()[this.planetId()]);
}
```

Never: `@Input()`/`@Output()` decorators, constructor DI, `any`, `*ngIf`/`*ngFor`, default exports
(except lazy routes), inline `template` or `styles` strings.

---

## Service patterns

All services are `providedIn: 'root'` singletons unless explicitly stated otherwise.

- **State services** (`GameStateService`) — hold private writable signals, expose public
  `.asReadonly()` views, provide typed mutation methods. No other service mutates state directly.
- **System services** — contain game logic; react to state via `effect()`, wrapping the body in
  `untracked()` to avoid circular dependencies.
- **Never** put game logic in components. Components read state and call service methods. That is all.

→ Canonical examples: [state and loop architecture](docs/agents/architecture/state-and-loop.md). Full signal hierarchy remains in that document.

---

## Component patterns

- `ChangeDetectionStrategy.OnPush` always; `track` in every `@for`.
- Keep templates thin — derive values with `computed()` in the class, not inline template logic.
- One component per file; keep components under ~200 lines (split if longer).
- BEM CSS class names: `block__element--modifier`.
- Import only what's needed — prefer specific imports over `CommonModule`.

---

## CSS standards

- **Separate files** — always use `styleUrl` pointing to a co-located `*.component.scss` file.
  Never use inline `styles` or `template` strings.
- **Design tokens only** — reference CSS custom properties from `styles/tokens.scss`; never hardcode
  colours, fonts, spacing, radius or transitions. No magic numbers (reference a token or comment why).
- **SCSS**, scoped component styles, no deep selectors.
- **No inline styles** except dynamic values (bar width, hue), which are set as CSS custom properties
  in the class (e.g. `--bar-width`), not as inline style strings.
- **Transitions follow the visual-value pattern**: tick-driven values use `... 1s linear`; the
  first-open `initial-load` variant uses ease-out. → **ARCHITECTURE.md › Visual value pattern**.

---

## File and folder naming

`kebab-case` for all files and folders: `feature-name.component.ts`, `feature-name.service.ts`,
`feature-name.model.ts` (interfaces/types), `.pipe.ts`, `.directive.ts`.

---

## Game-specific rules

- **Whole-unit gameplay quantities:** population and resource quantities shown to players use whole
  units. Spendable resource balances, quotes, reservations and actual debits must also use whole units;
  hiding fractional spending behind rounded text is not acceptable. Decimal coefficients may be used
  in calculations. For costs, combine each resource's calculated charges within one payment, then round
  each resource total up once; never round per resident/tonne. Positive costs cannot become free.
  Production and natural growth carry unfinished fractional progress across years/save-load; credit
  only completed whole resources/residents. Remainders are not spendable balances or existing residents.
  Do not discard them each year. Annual colony consumption aggregates per planet/resource then rounds
  up once, never per resident; isolated outpost demand stays separate. Colony storage capacity rounds
  down after calculating 120% of whole annual need; capacity shrink does not destroy retained stock.
  Dyson coverage and power output may show decimals. Other decimal displays need explicit approval.
  Colonization coverage/growth/launch percentages use whole percentages, with "less than 1%" for
  small positive values; display rounding must not falsely imply completion or self-sufficiency.
  See [D1 precision decisions](docs/agents/decisions/colonization-economy.md).
- **Pure value derivation** — every visual value that changes over time is computed from `gameYear`
  via a pure function (`getValueAtYear()`), never stored as animation/transition state. This is what
  makes save/load safe. → [State and loop: visual value pattern](docs/agents/architecture/state-and-loop.md#visual-value-pattern).
- **No `setTimeout`/`setInterval` in components** — the only game timer lives in `GameLoopService`.
- **No direct DOM manipulation in services** — services update signals; components react.
- **Canvas components** (`OrreryComponent`, `MercuryGridComponent`) own their RAF loop: start in
  `ngAfterViewInit`, cancel in `ngOnDestroy`, pause when hidden, and **read signals once into locals
  at the top of the RAF callback** — never call signal getters mid-render. → [Rendering and events](docs/agents/architecture/rendering-and-events.md).

---

## Memory leak prevention

Every component that creates a subscription, interval, listener, RAF loop, or Three.js resource MUST
clean it up on destroy. No exceptions — this is the most-reviewed thing in the codebase.

- **RxJS subscriptions** — always `.pipe(takeUntilDestroyed(this.destroyRef))`. Never manual
  unsubscribe arrays. (Prefer signals over Observables in the first place.)
- **Effects** — `effect()` auto-disposes on destroy; no manual cleanup.
- **RAF loops** — store the id; `cancelAnimationFrame()` in `ngOnDestroy`.
- **`setInterval`/`setTimeout`** — store the ref and clear on destroy. (Game ticks: `GameLoopService`
  only.)
- **Manual DOM listeners** (e.g. canvas mouse events) — `removeEventListener` in `ngOnDestroy`.
- **Three.js** — in `ngOnDestroy`, traverse the scene and dispose every geometry, material and
  texture, then `renderer.dispose()`. Failing to do this is the #1 source of GPU leaks in web games.

→ Code patterns for each of the above: **ARCHITECTURE.md** (Canvas components / cleanup sections).

---

## Audio context

Browsers block audio until the first user interaction. Never call `AudioService` methods before then;
`AudioService.initialise()` must run inside a user event handler (owned by `GameShellComponent`), not
in a constructor or `ngOnInit`. → [Styles and platform: audio autoplay](docs/agents/architecture/styles-platform.md#audio-autoplay-policy).

## Placeholder assets

Helioscape needs a lot of visual and audio assets. Missing art or sound must **never** block a
feature. When a prompt requires an asset that doesn't exist yet, generate a clearly-marked
placeholder at the exact path and size the code expects, then continue.

- AI-generated placeholders live under `public/assets/ai/<category>/...`.
- Final human-made assets live under `public/assets/human/<category>/...`.
- Do not mix AI assets into the human bucket or vice versa.
- During the POC phase, mock or AI-authored game data lives under
  `public/data/ai/<domain>/...`. Keep an explicit `purpose`/placeholder notice in its data contract.
- Missing human-authored data does not block a POC feature or plan when validated mock data can
  exercise it. Track each replacement in `docs/agents/TODO.md` by path and describe what human
  content will replace it. Mock data is not production approval or release-ready content.

- **Visual assets** (planet textures, planet-state vignettes, culture-event portraits, tech-tree and
  UI icons, Mercury building sprites) → a simple **placeholder SVG** built from basic shapes
  (`<rect>`, `<circle>`, `<polygon>`, ...), correctly sized, that the user can swap later. Examples:
  an Earth texture is green blobs on a blue field at 2:1; a landscape vignette is a blue sky
  rectangle, a green ground rectangle, brown-trunk + green-triangle trees, and a yellow sun disc.
  Include a `<!-- PLACEHOLDER -->` comment and a visible marker (dashed border/label).
  Procedure + recipes + default sizes: `.github/skills/create-placeholder-svg`.
- **Sound effects** (clicks, notifications, milestone stings, ambient beds) → a short, basic
  **placeholder WAV** (a brief synthesised tone of the right category/length), generated with the
  no-dependency Node script in `.github/skills/create-placeholder-audio`, at the path the code
  references.

Placeholders must be obvious placeholders, live where the consuming code looks for them, and be
called out in your summary so the user knows to replace them.

POC data follows the same replaceable-content policy: keep it in the AI data folder, preserve its
mock/POC purpose through loading and derived results, and never describe it as human-authored or
production-approved. Do not make production map authoring a blocker for POC implementation.

## Tauri API calls

Only `SaveService` and `SettingsService` touch Tauri APIs (plugin-store, window, etc.) — no other
service or component. Always guard with `const isTauri = '__TAURI__' in window;` and provide a
`localStorage` fallback so the app runs in the browser during development. → **ARCHITECTURE.md ›
Tauri integration points**.

## Save schema during development

No production save format exists yet. Treat `SerializedGameState` as the exact current schema.
When persisted state changes, update serialization and hydration directly. Never add save versions,
migrations, legacy field aliases, missing-field defaults, or other compatibility code for older
development saves. Development saves may be overwritten or discarded when needed for development
or validation; preserving them is not a priority. Current-schema save/load must still work correctly.

Once the game is operating in production for players, preserve player saves and plan backward
compatibility for save-format changes. Building or previewing a production configuration for
development validation does not by itself start that phase.

---

## What to do when a prompt is ambiguous

1. Ask the user a few high-value clarifying questions if this could affect gameplay; otherwise
state assumptions explicitly and proceed so the team is never blocked.

## What never to do

- Never use `any`
- Never use `document.querySelector` in a service
- Never subscribe to Observables without unsubscribing (prefer signals; if Observable is
  necessary, use `takeUntilDestroyed()`)
- Never hardcode game data in TypeScript — all content comes from JSON in `src/data/`
- Never put `providedIn: 'root'` on a service that should be feature-scoped
- Never write a component longer than ~200 lines — split it
- Never block a feature on missing art or sound — generate a placeholder asset instead (see
  "Placeholder assets")

---

## File-length and data-scaling rules

These rules mirror `.cursor/rules/file-length.mdc` and apply to every agent and every prompt.

- No logic/code file (TypeScript, JavaScript, C#, Python, or similar) may exceed **200 lines**.
- Before adding logic to a file, check whether the change would push it beyond 200 lines. If so,
  split it into focused single-responsibility modules, utilities, services, or components.
- Never build monolithic JSON data trees. Split large static datasets into focused files.
- Terraforming data must follow the planet-and-phase splitting pattern.

## Response style — caveman full

These rules mirror `.cursor/rules/caveman.mdc` and apply to every response unless the user says
`stop caveman`, `normal mode`, or selects another intensity with `/caveman lite|full|ultra`.

- Default intensity: **full**. Keep all technical substance; remove fluff.
- Drop unnecessary articles, filler, pleasantries, and hedging. Fragments are acceptable.
- Prefer short familiar words. Keep technical terms, code, API names, CLI commands, commit keywords,
  and exact error strings unchanged.
- Use standard well-known technical acronyms only. Never invent prose abbreviations such as `cfg`,
  `impl`, `req`, `res`, or `fn`. Do not use causal arrows in prose.
- Preserve user's dominant language. Compress style, not language.
- Never name or announce response style unless user explicitly asks about it.
- Avoid decorative tables, emoji, long raw logs, repeated facts, and unnecessary tool narration.
- Code, commit messages, and PR text use normal professional language.
- Use normal clear prose for security warnings, irreversible-action confirmations, ordered procedures,
  or any case where compression risks ambiguity. Resume terse style afterward.
- Higher-priority system/developer requirements, including required progress updates and safety
  communication, take precedence.
