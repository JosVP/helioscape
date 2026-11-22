# Helioscape TODO Tracker

Single source of truth for deferred features and integration work that is not yet implemented.

Keep only live work here. Delete an entry when its acceptance checks pass; do not keep a completed
archive. No inline `// TODO:` comments in code.

## Current delivery priority — 2026-11-01

Near-final gameplay, correctness, native-game controls and visual polish come first. Comprehensive
accessibility is deferred to a dedicated pass after the core game is near-final. Preserve existing
basics/settings; blocking overlays, unusable controls and essential readability remain current bugs.
Canonical policy: [AGENTS.md](../../AGENTS.md#product-interaction-and-current-priorities).

---

## Remaining TODOs

### CultureEventService — apply authored choice effects

- **Files**: `src/app/core/systems/culture-event.service.ts`,
  `public/data/culture-events.json`
- **TODO**: When choice data gains non-empty `effects`, dispatch its `TechEffect` values through
  `TechTreeService.applyEffects()` while retaining the existing tag and Venus-spin handling.
- **Depends on**: Authored non-empty choice effects in `culture-events.json`.
- **Acceptance**: Tests cover each authored effect type and prove choices cannot apply twice.

### SettingsService — Tauri fullscreen and durable settings

- **File**: `src/app/core/services/settings.service.ts`
- **TODO**: Under the existing `__TAURI__` guard, apply fullscreen with Tauri's window API and load
  and save settings through an approved Tauri persistence plugin. Keep `localStorage` as browser
  fallback and define one clear precedence rule when both stores exist.
- **TODO**: Validate whether the chosen Tauri runtime exposes a supported VSync toggle. If not,
  remove or disable the setting instead of presenting a control that has no effect.
- **Depends on**: A complete Tauri application configuration/source and plugin permissions. The
  `src-tauri` directory exists, but directory presence alone does not provide a runnable desktop app.
- **Acceptance**: Browser and Tauri paths both round-trip settings; fullscreen reflects actual
  window state; VSync is either functional or not offered.

### Probe missions — typed persistent state

- **Files**: `src/app/core/models/`, `src/app/core/services/game-state/`,
  `src/app/core/services/game-state.service.ts`
- **TODO**: Add typed `ProbeMissionState` for outbound, target, return, and completion stages, with
  readonly signals and exact reset/serialize/hydrate support. Preserve implemented
  `EuropaImpactMissionState`, permanent `JovianExportNetworkState` records, extraction-rate/delivery
  progress, and Venus nitrogen-export activation year; do not recreate retired moon capture state.
- **Depends on**: Final probe rules, not replacement or reimplementation of existing moon/export state.
- **Acceptance**: Save/load preserves every probe stage without changing Europa impact or permanent
  Ganymede/Callisto assignments; timeline replacement cannot replay a completed probe.

### Probe missions — optional science missions and path bonus

- **Files**: New `src/app/core/systems/probe.service.ts`, new
  `public/data/probe-missions.json`, planet-panel UI
- **TODO**: Add optional Mars, Venus, and Europa probes with outbound/return transit, tracking UI,
  and a returned-data bonus applied to the chosen terraforming path.
- **Depends on**: Persisted probe state; planet-panel navigation.
- **Acceptance**: Missions advance from `gameYear`, survive save/load, cannot launch twice, and apply
  their bonus once on completion.

### Orrery — future probe transit visualisation

- **Files**: `src/app/features/orrery/` and focused helper modules
- **TODO**: Render in-transit probes along pure year-derived routes with trails and persistent ETA
  labels, reusing existing Europa impact-transit projection helpers. Keep Europa's impact route and
  permanent Ganymede/Callisto processed-ice export visuals unchanged; do not restore moon relocation
  or capture visuals. Keep focused helpers within file limits and own probe label/resource cleanup.
- **Depends on**: Persisted probe state and authored probe mission timing.
- **Acceptance**: Visual position is deterministic from save state plus `gameYear`; pause/load is
  stable; labels, renderer, geometry, materials, textures, listeners, and observers are cleaned up.

### Infrastructure health — orbital effectiveness and power balance

- **Files**: `src/app/core/models/`, `src/app/core/services/game-state/`, system/UI owners to be
  selected during design
- **TODO**: Add persisted 0–100 health by orbital infrastructure ID and a canonical power-balance
  model. Define degradation, repair, CME interaction, and how health scales infrastructure output.
  Do not duplicate Mercury local-power state.
- **Depends on**: Approved maintenance/economy rules and infrastructure ID catalog.
- **Acceptance**: Health and power effects are deterministic, visible, repairable, and save-safe.

### KardashevService — interstellar seed-ship condition

- **Files**: `src/app/core/systems/kardashev.service.ts`, future interstellar system/state
- **TODO**: Replace the hardcoded `false` for `interstellar_seed_ship_launched` with a persisted,
  authoritative launch state or completed launch tech/project.
- **Depends on**: Late-game interstellar feature.
- **Acceptance**: Launching once completes the milestone once and survives save/load.

### Mercury units — miner/vehicle movement

- **Files**: `src/app/core/models/mercury-state.model.ts`, `src/app/core/services/game-state/`,
  `src/app/features/mercury/mercury-grid/`
- **TODO**: Extend aggregate miner assignments with deterministic unit/route state. Animate assigned
  miners between refinery and mine waypoints, including reassignment transit and no production while
  travelling. Reuse the canvas render pipeline; do not add a competing HTML/SVG movement system.
- **Depends on**: Unit route/path rules.
- **Acceptance**: Movement derives from `gameYear` or the shared pause-aware visual clock, respects
  terrain/no-build rules, pauses correctly, and survives save/load without jumps.

### Mercury infrastructure paths — routed resource flow

- **Files**: `src/app/core/models/mercury-state.model.ts`, `src/app/core/services/game-state/`,
  `src/app/features/mercury/mercury-grid/`, Mercury HUD
- **TODO**: Add serialized `mercuryPaths`, path-drawing interaction, orthogonal/straight segment
  validation, building collision feedback, rendering, and connectivity-based resource flow. Keep
  underground power lines visual-only if that rule remains approved.
- **Depends on**: Final routing and resource-flow design.
- **Acceptance**: Valid paths persist; invalid segments cannot commit; connected buildings flow
  resources and disconnected buildings do not.

---

## Repository audit follow-ups — 2026-10-31

Verified context and browser evidence: [repository audit](audits/repository-audit-2026-10-31.md).
Keep deferred work here only; the audit is evidence, not a second task tracker.

### Phase-event costs — authoritative affordability and complete semantics

- **Files**: `src/app/core/systems/terraforming/terraforming-phase-event.service.ts`,
  `terraforming-cost.service.ts`, phase-event UI and authored cost data.
- **TODO**: Reject unaffordable responses before any mutation and expose the same visible blocker
  in UI. Define whether `dysonPercent` reserves output, borrows panels, or spends a capacity budget;
  define how `mercuryComponents` is fulfilled. Implement those authored cost types, rather than
  silently treating them as free. Respect available resources after reservations.
- **Depends on**: Explicit authored semantics for non-resource cost types.
- **Acceptance**: Each cost type covers zero/exact funds, reservations, stale clicks, no mutation
  after rejection, and exact one-shot settlement.

### Dyson completion — borrowed panels and attainable Type 2

- **Files**: `src/app/core/systems/dyson.service.ts`, `dyson-coverage.service.ts`,
  `src/app/core/services/game-state/dyson-state.selectors.ts`.
- **TODO**: Align production ceiling with net-coverage allocation accounting, or supply a documented
  shade release/replacement path. Borrowed Venus panels currently reduce net coverage while the
  producer caps total panels at the unallocated full-coverage count.
- **Acceptance**: Every supported shade/mirror path can reach 100% net coverage; actual production,
  ETA and milestone detection agree. Preserve intended throughput and resource balance.

### First Era Complete — canonical habitability and colony self-sufficiency

- **File**: `src/app/core/systems/kardashev.service.ts` and milestone tests.
- **TODO**: Replace shared `terraformingPhase >= 3` habitability inference with approved canonical
  per-world conditions, including Earth. Decide whether the colony condition means population
  threshold or actual Self-Sufficiency; current predicate checks population only.
- **Depends on**: One explicit definition matching the GDD and current colonization model.
- **Acceptance**: Earth plus a genuinely completed living world qualifies; two unfinished phase-3
  worlds do not. Each Venus path and early domed colonies have explicit expected outcomes.

### Culture content and campaign boundaries

- **Files**: `src/app/core/systems/culture-event-trigger.service.ts`, `notification.service.ts`,
  `public/data/bio-phases.json`, `public/data/research-tracks.json`, culture-event catalogs.
- **TODO**: Cancel delayed culture callbacks and clear campaign-local unread notifications on
  canonical state timeline replacement. Guard callbacks synchronously against revision changes.
- **TODO**: Author or correct nine unresolved research/fork/composer culture-event IDs; add catalog
  referential-integrity tests. Composer requests now use the canonical queue, but absent authored
  event definitions still cannot display.
- **Acceptance**: Same-year and older-save loads/new games cannot receive previous-campaign events;
  all authored event requests resolve to a catalog entry and fire once.

### Accessible overlays, tabs and canvas exploration

- **Priority**: Broad focus/keyboard/ARIA/screen-reader work is deferred to the post-core accessibility
  pass. Fix overlays that obscure/block game controls now; do not regress working game input.
- **Files**: Shared UI primitives; settings/save/fork/Dyson/terraforming dialogs; culture cards;
  research map; Mercury grid.
- **TODO**: Add shared focus entry/trap/restore and proper background isolation for standalone
  dialogs. Move the Dyson ledger out of the resource-bar stacking context. Preserve pause-menu
  trapping and mandatory-fork behavior.
- **TODO**: Align culture choice keyboard traversal with actual button focus, including Shift+Tab
  and disabled choices. Add complete tab keyboard/ARIA contracts, focus-visible research exploration,
  and viewport-following/announced Mercury keyboard placement.
- **Acceptance**: Keyboard-only users can inspect, commit, cancel and return to their trigger; active
  dialogs cover and isolate all background controls, including an open planet dossier.

### Responsive layouts and preference guarantees

- **Priority**: Supported-window usability remains current game polish. Complete accessibility
  scaling/motion/colorblind coverage belongs to the later dedicated accessibility pass.
- **Files**: Settings/title dialogs, resource bar, Mercury layout, Research Hub and render adapters.
- **TODO**: Extend compact layout beyond the now-fixed narrow dossier tabs. Audit scroll/reachable
  actions at small heights and UI scale 150–200%; add compact resource/research and Mercury sidebar
  layouts. Do not hide functional copy to make space.
- **TODO**: Combine OS and app reduced-motion preferences for nonessential canvas motion. Implement
  promised colorblind shapes/patterns or narrow the setting description; global contrast needs a
  rendered check beyond token contrast.
- **Acceptance**: Essential controls remain reachable across approved window/scale combinations;
  preference descriptions match actual browser and renderer behavior.

### Architecture documentation and remaining oversized modules

- **Files**: `AGENTS.md`, `docs/agents/ARCHITECTURE.md`, code-map domains and six existing oversized
  non-spec TypeScript modules, especially `src/app/core/services/game-state.service.ts`.
- **TODO**: Reconcile canonical `public/data` paths, current game-clock cadence/speed options, current
  Moon navigation, asset locations and actual desktop scaffold status. Split remaining oversized
  logic by domain without changing behavior; avoid another monolithic state facade.
- **Acceptance**: Instructions/GDD clearly distinguish implemented rules from planned ones; every
  active logic file meets the agreed 200-line limit with preserved tests and APIs.

---

## Delivery plan

1. **Culture choices**: author non-empty effects, then wire and test effect dispatch.
2. **Outer-system extension**: approve probe rules, then add persisted probe state, gameplay and
   visuals in that order. Preserve Europa's impact state/transit and permanent Ganymede/Callisto
   water-export networks; extraction-rate and delivery-progress state is already implemented.
3. **Venus infrastructure**: cloud-city and hybrid transition gameplay is complete; keep the separate
   infrastructure-health/power-balance TODO scoped to future orbital systems.
4. **Mercury simulation depth**: approve route rules, add infrastructure connectivity, then layer
   unit movement on the same route model.
5. **Late game**: implement seed ships before the interstellar milestone.
6. **Desktop polish**: complete Tauri application configuration/permissions, then implement durable settings and fullscreen;
   expose VSync only if the runtime supports it.

For each step: update the smallest domain code map when public responsibilities change, add focused
tests for state transitions and save/load, run the relevant test files, then run `npm run build`.
