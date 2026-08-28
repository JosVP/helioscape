# Helioscape TODO Tracker

Single source of truth for deferred features and integration work that is not yet implemented.

Keep only live work here. Delete an entry when its acceptance checks pass; do not keep a completed
archive. No inline `// TODO:` comments in code.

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
- **Depends on**: Tauri application scaffold/plugin permissions; this repository currently has JS
  packages but no `src-tauri` application directory.
- **Acceptance**: Browser and Tauri paths both round-trip settings; fullscreen reflects actual
  window state; VSync is either functional or not offered.

### Captured Jovian moon exports — Ganymede and Callisto

- **Files**: Terraforming always-available actions, Jovian mission state, Mercury logistics, and
  Mars/Wild Venus water-delivery UI.
- **TODO**: Implement Ganymede/Callisto capture and water exports to Mars or Wild Venus. Reuse the
  persisted Jovian mission state and existing orrery transit behavior. Do not reuse Europa's
  dedicated Anchoring Network, Redirection Array, or Guidance Fleet.
- **Depends on**: Final extraction-rate, destination-assignment, and captured-orbit rules.
- **Acceptance**: A moon can be assigned once, arrives guaranteed, remains captured, exports water
  deterministically, and round-trips through save/load without conflicting with Europa's impact.

### Probe missions — optional science missions and path bonus

- **Files**: New `src/app/core/systems/probe.service.ts`, new
  `public/data/probe-missions.json`, planet-panel UI
- **TODO**: Add optional Mars, Venus, and Europa probes with outbound/return transit, tracking UI,
  and a returned-data bonus applied to the chosen terraforming path.
- **Depends on**: Persisted probe state; planet-panel navigation.
- **Acceptance**: Missions advance from `gameYear`, survive save/load, cannot launch twice, and apply
  their bonus once on completion.

### Orrery — probe transit visualisation

- **Files**: `src/app/features/orrery/` and focused helper modules
- **TODO**: Render in-transit probes along pure year-derived routes with trails and persistent ETA
  labels. Keep the existing Europa moon transit route unchanged.
- **Depends on**: Persisted probe state and probe mission timing.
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

## Delivery plan

1. **Culture choices**: author non-empty effects, then wire and test effect dispatch.
2. **Outer-system work**: approve Ganymede/Callisto export and probe rules, then build captured-moon
  exports and probe gameplay without changing Europa's existing orrery transit.
3. **Venus infrastructure**: cloud-city and hybrid transition gameplay is complete; keep the separate
   infrastructure-health/power-balance TODO scoped to future orbital systems.
4. **Mercury simulation depth**: approve route rules, add infrastructure connectivity, then layer
   unit movement on the same route model.
5. **Late game**: implement seed ships before the interstellar milestone.
6. **Desktop polish**: add Tauri scaffold/permissions, then implement durable settings and fullscreen;
   expose VSync only if the runtime supports it.

For each step: update the smallest domain code map when public responsibilities change, add focused
tests for state transitions and save/load, run the relevant test files, then run `npm run build`.
