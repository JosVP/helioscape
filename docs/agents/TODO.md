# Helioscape TODO Tracker

Single source of truth for deferred features and integration work that is not yet implemented.

Keep only live work here. Delete an entry when its acceptance checks pass; do not keep a completed
archive. No inline `// TODO:` comments in code.

---

## Remaining TODOs

### Game startup — deterministic system activation and new-game setup

- **Files**: `src/app/features/game-shell/game-shell.component.ts`,
  `src/app/features/title-screen/save-slot-panel/save-slot-panel.component.ts`,
  `src/app/core/services/game-state.service.ts`
- **TODO**: Create one new-game path that reads the requested `slot` (default 1), resets state,
  seeds `BioPhaseService` phase/composer state, records the current slot, and writes the initial save.
  Remove the split reset ownership between title-screen controls and the game shell.
- **TODO**: Eagerly instantiate every effect-driven game system needed from the first game year.
  `KardashevService`, `ResearchService`, and `BioPhaseService` are current gaps; audit the full
  effect-service list when wiring this.
- **Depends on**: Nothing.
- **Acceptance**: A fresh campaign has populated bio state, correct current slot, an initial save,
  and all yearly systems running before the first tick. Direct `/game` navigation uses slot 1.

### CultureEventService — resume saved queue after hydration

- **Files**: `src/app/core/services/save.service.ts`,
  `src/app/core/systems/culture-event.service.ts`
- **TODO**: Call `resumeQueueAfterLoad()` after `GameStateService.hydrate()` completes. Avoid a
  persistence-to-system dependency cycle; use a small post-load coordinator if needed.
- **Depends on**: Nothing.
- **Acceptance**: Loading a save with queued events resumes display once, with normal spacing.

### CultureEventService — apply authored choice effects

- **Files**: `src/app/core/systems/culture-event.service.ts`,
  `public/data/culture-events.json`
- **TODO**: When choice data gains non-empty `effects`, dispatch its `TechEffect` values through
  `TechTreeService.applyEffects()` while retaining the existing tag and Venus-spin handling.
- **Depends on**: Authored non-empty choice effects in `culture-events.json`.
- **Acceptance**: Tests cover each authored effect type and prove choices cannot apply twice.

### Culture event card — accidental-click guard

- **File**: `src/app/features/culture-events/culture-event-card/`
- **TODO**: Block pointer input for the first 800 ms after a card becomes visible, then restore it.
  Apply the guard to each appearance, not only component creation, and respect reduced motion
  without weakening click protection.
- **Depends on**: Nothing.
- **Acceptance**: Immediate clicks cannot choose or close; input works after 800 ms.

### Planet panel — Moon routing and remaining world detail surfaces

- **Files**: `src/app/features/game-shell/game-shell.component.ts`,
  `src/app/features/game-shell/game-shell.component.html`,
  `src/app/features/planet-panel/`, `src/app/features/hud/planets-menu/planets-menu.component.ts`
- **TODO**: Consume `moonTabRequested$` and open the Earth panel in its Moon view. Integrate the
  existing Moon, research, and bio components into a coherent panel navigation model. Add any
  still-missing research-track and planet vignette presentation without duplicating Research Hub
  logic.
- **Depends on**: Current planet-panel dossier and focused orrery view.
- **Acceptance**: Moon menu opens Moon content; Earth/Mars/Venus expose only valid tabs; research,
  bio, and terraforming state remain reachable and preserve selection while the panel is open.

### Audio system — playback API, volume routing, and game hooks

- **Files**: `src/app/core/services/audio.service.ts`,
  `src/app/core/services/settings.service.ts`,
  `src/app/core/systems/culture-event.service.ts`,
  `src/app/core/systems/dyson.service.ts`,
  `src/app/core/systems/mercury-build.service.ts`
- **TODO**: Extend the current initialise-only service with typed music/SFX playback and
  master/music/SFX gain controls. Apply settings changes live. Add hooks for culture-event display,
  CME impact, Dyson tier completion, and Mercury orbital build completion.
- **Depends on**: Nothing; generate clearly marked placeholder audio at stable paths when final
  assets are unavailable.
- **Acceptance**: Audio still starts only after user interaction; each hook fires once; all gain
  settings update active playback; missing assets fail safely.

### SettingsService — Tauri fullscreen and durable settings

- **File**: `src/app/core/services/settings.service.ts`
- **TODO**: Under the existing `__TAURI__` guard, apply fullscreen with Tauri's window API and load
  and save settings through an approved Tauri persistence plugin. Keep `localStorage` as browser
  fallback and define one clear precedence rule when both stores exist.
- **TODO**: Validate whether the chosen Tauri runtime exposes a supported VSync toggle. If not,
  remove or disable the setting instead of presenting a control that has no effect.
- **Depends on**: Tauri application scaffold/plugin permissions; this repository currently has JS
  packages but no `src-tauri` application directory.
- **Acceptance**: Browser and Tauri paths both round-trip settings; fullscreen reflects actual
  window state; VSync is either functional or not offered.

### Outer-system missions — persisted Jovian moon and probe state

- **Files**: `src/app/core/models/`, `src/app/core/services/game-state/`,
  `src/app/core/services/game-state.service.ts`
- **TODO**: Replace relocation-only cross flags with typed `JovianMoonState` records covering
  assignment, destination, commitment/arrival years, extraction rate, capture/impact status, and
  destruction. Add typed `ProbeMissionState` records for outbound, target, return, and completion
  stages. Expose readonly signals and exact-schema reset/serialize/hydrate support.
- **Depends on**: Final moon/probe mission rules.
- **Acceptance**: Save/load preserves every in-transit and captured state; Europa impact and icy-moon
  capture cannot produce contradictory assignments.

### Probe missions — optional science missions and path bonus

- **Files**: New `src/app/core/systems/probe.service.ts`, new
  `public/data/probe-missions.json`, planet-panel UI
- **TODO**: Add optional Mars, Venus, and Europa probes with outbound/return transit, tracking UI,
  and a returned-data bonus applied to the chosen terraforming path.
- **Depends on**: Persisted probe state; planet-panel navigation.
- **Acceptance**: Missions advance from `gameYear`, survive save/load, cannot launch twice, and apply
  their bonus once on completion.

### Orrery — Jovian moon and probe transit visualisation

- **Files**: `src/app/features/orrery/` and focused helper modules
- **TODO**: Render in-transit moons/probes along pure year-derived Bezier routes from Jupiter's
  reference position, with trails and persistent ETA labels. Render captured moons at their target.
  Add label-renderer lifecycle and disposal without growing the component past file limits.
- **Depends on**: Persisted Jovian moon/probe state and probe mission timing.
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

### Venus sky cities — runtime state and Mercury build flow

- **Files**: `src/app/core/services/game-state/`, `src/app/core/systems/terraforming/`,
  `src/app/core/systems/mercury-build.service.ts`, `public/data/mercury-components.json`,
  planet-panel UI
- **TODO**: Implement the existing `venus_aa_sky_city` data effect. Track city count/status, add the
  three-component Mercury build path, enforce limits, and connect the Phase 2 buoyancy event to
  grounding, conversion, active lift, or loss. Implement Wild-Venus terminator rail as its own
  larger project.
- **Depends on**: Infrastructure health/power decision for active-lift cost semantics.
- **Acceptance**: Sky-city actions change real state; buoyancy outcomes alter city operation;
  Mercury queues and save/load preserve all progress.

### KardashevService — self-sustaining colony condition

- **Files**: `src/app/core/systems/kardashev.service.ts`, future colony population system
- **TODO**: Add the population-producing colony system, then validate or retune the current 10,000
  population threshold used by `first_self_sustaining_colony`.
- **Depends on**: Colony-management design.
- **Acceptance**: Normal gameplay can satisfy the condition from persisted population state.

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

## Delivery plan

1. **Runtime correctness**: game startup/new-save flow, eager services, culture queue resume, and
   culture-card click guard. These are small, user-visible correctness gaps with no design blocker.
2. **Planet-panel integration**: Moon routing plus existing research/bio surfaces. This exposes code
   already present and establishes the host needed by probe UI.
3. **Audio foundation**: build playback/gain API once, then wire all current audio hooks together.
4. **Outer-system foundation**: approve moon/probe rules, add typed persisted state, then build probe
   gameplay and orrery transit visuals in that order.
5. **Venus infrastructure**: settle health/power semantics, implement sky-city state/builds, then wire
   buoyancy and terminator-rail outcomes.
6. **Mercury simulation depth**: approve route rules, add infrastructure connectivity, then layer
   unit movement on the same route model.
7. **Late game**: implement colony population before the self-sustaining milestone; implement seed
   ships before the interstellar milestone.
8. **Desktop polish**: add Tauri scaffold/permissions, then implement durable settings and fullscreen;
   expose VSync only if the runtime supports it.

For each step: update the smallest domain code map when public responsibilities change, add focused
tests for state transitions and save/load, run the relevant test files, then run `npm run build`.
