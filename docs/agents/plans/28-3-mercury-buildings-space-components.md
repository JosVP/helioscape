# Plan: 28-3 — Mercury: Buildings, Space Components & Queue Rules

**Block**: 28-3 | **Agent**: developer
**Depends on**: Block 9 (MercuryBuildService), 25-4 (units/miners), 25-5 (upgrades), 25-9 (reservation accounting)
**Priority**: MEDIUM — major content gaps found in playtest

---

## Before you start

Read `public/data/mercury-buildings.json` — understand current building catalogue.
Read `public/data/mercury-components.json` — space components already defined?
Read `src/app/features/mercury/mercury-hud/build-menu/` — right-side menu structure.
Read `src/app/core/systems/mercury-build.service.ts` — build queue and dispatch logic.
Read `docs/GDD/main-gdd.md` § Mercury buildings and space components.

---

## Problem statement (from playtest)

1. **Missing buildings in right-side menu**: mass driver, fusion reactor, and others from the GDD
   are not available to build.
2. **Space components**: orbital laser, skyhook, and other components are missing.
3. **Max-per-type limits**: each planet should only be allowed 1 skyhook, but can have multiple
   orbital lasers. These limits must be enforced in the build menu and build service.
4. **"Already queued or built" indicator inconsistent**: only shown for "Orbital Deployment Network"
   but not for other components.
5. **Miners can't be assigned to refineries** — the assign action is missing or broken.
6. **Dyson panels should pause when something is in the build queue** — if the queue is non-empty,
   Dyson production pauses (or shows a "paused" state in the UI).

---

## Architecture & Strategy

### Building catalogue completeness

Add ALL missing Mercury buildings from the GDD to `mercury-buildings.json`. Minimum set:
- `factory` (required for step 4 — see 28-1)
- `mass_driver` (launches resources/components to orbit)
- `fusion_reactor` (power generation)
- `solar_array` (already exists — confirm)
- `mining_outpost` (already exists — confirm)
- `rare_metals_refinery` (already exists)
- `volatiles_extractor` (already exists or add)

Each entry needs: `id`, `name`, `description`, `category`, `buildCost`, `powerCost`, `footprint`,
`allowedSlotType` (null = any open tile), `maxPerBase` (null = unlimited).
All missing buildings get placeholder SVG at `public/assets/ai/svg/buildings/<id>.svg`.

### Space components completeness

`public/data/mercury-components.json` defines what can be built and launched into space.
Add missing components:
- `orbital_laser` — multiple allowed per planet (no `maxPerPlanet`, or high limit)
- `skyhook` — `maxPerPlanet: 1` per destination planet
- `orbital_relay` — 1 per planet
- Others from GDD as applicable

Each component: `id`, `name`, `description`, `buildCost`, `powerCost`, `destinationPlanet` (or null
for universal), `maxPerPlanet` (null = unlimited), `buildTimeYears`.

### Max-per-type enforcement

`MercuryBuildService.canBuild(componentId, destinationPlanetId): boolean`:
- Look up `maxPerPlanet` from JSON.
- Count how many of this component type are already built + queued for that destination.
- Return false if at or over limit.

In the build menu component: for each space component, show a `[disabled]` state with tooltip
`"Already built — only 1 skyhook per planet"` when `!canBuild(...)`.

### "Already queued/built" indicator — consistent display

The indicator should show on **all** space component items in the build menu when
`!canBuild(id, destinationPlanetId)`. Use the same chip/badge pattern for all. The text:
- If max is 1: "Already built" or "Already queued"
- If max > 1: "X / Y built"

### Miners → Refineries assignment

This was partially built in Block 25-4. Investigate why it's broken:
- Check `MercuryBuildService` or a unit service for an `assignMinerToRefinery(minerId, refineryId)` method.
- Check the UI: is there a click handler on refinery buildings that opens an assignment panel?
- Fix: when a refinery is selected (inspected), show any idle miners and allow assigning them.
  When a miner is assigned, the refinery's output rate increases by the miner's contribution.

If the assignment logic doesn't exist at all, add it:
- `GameStateService`: `minerAssignments: Record<minerId, refineryId | null>`.
- `MercuryBuildService.assignMiner(minerId, refineryId)`.
- UI: refinery inspect panel shows "Assign Miner" button if idle miners exist.

### Dyson panels pause when queue non-empty

`DysonService` (or equivalent): add a check in the tick handler —
if `gameState.mercuryBuildQueue().length > 0`, set `dysonPaused = true` and skip production.
Show a "Paused — build queue active" badge in the Dyson panel / resource bar.

The GDD reason: Mercury's power and workforce are consumed by construction; panels can't be
mass-produced at full rate while other builds are in progress.

---

## Files to create / modify

| File | Change |
|---|---|
| `public/data/mercury-buildings.json` | Add factory, mass_driver, fusion_reactor (and any other missing GDD buildings) |
| `public/data/mercury-components.json` | Add orbital_laser, skyhook, orbital_relay with maxPerPlanet limits |
| `src/app/core/systems/mercury-build.service.ts` | Add `canBuild()` with max-per-type check; `assignMiner()` if absent |
| `src/app/core/services/game-state.service.ts` | Add `minerAssignments` map if absent |
| `src/app/features/mercury/mercury-hud/build-menu/build-menu.component.ts` + `.html` | Render all buildings/components; "already built" indicator on all items; disable at limit |
| `src/app/features/mercury/mercury-hud/space-tab/space-tab.component.html` | Apply consistent max-limit indicator to all components |
| `src/app/features/mercury/mercury-hud/inspect-panel/inspect-panel.component.ts` + `.html` | Refinery inspect: show miner assign button |
| `src/app/core/systems/dyson.service.ts` | Pause production when build queue non-empty |
| `src/app/features/hud/dyson-bar/dyson-bar.component.html` | Show "Paused" state indicator |
| `public/assets/ai/svg/buildings/factory.svg` | Placeholder SVG (create-placeholder-svg) |
| `public/assets/ai/svg/buildings/mass-driver.svg` | Placeholder SVG |
| `public/assets/ai/svg/buildings/fusion-reactor.svg` | Placeholder SVG |

---

## Subtasks

### Milestone 1 — Data
- [ ] `mercury-buildings.json`: add factory, mass_driver, fusion_reactor with placeholder paths.
- [ ] `mercury-components.json`: add orbital_laser, skyhook, orbital_relay with limits.

### Milestone 2 — `canBuild()` and limit enforcement
- [ ] `MercuryBuildService.canBuild(id, destPlanetId)`: check built + queued count vs. `maxPerPlanet`.
- [ ] Build menu: `[disabled]="!canBuild(item)"` + tooltip text for all space components.

### Milestone 3 — "Already built" indicator
- [ ] Extract shared `<app-build-limit-badge>` or inline badge. Apply to ALL space component
  items uniformly.

### Milestone 4 — Miners → Refineries
- [ ] Verify 25-4 assignment state. Fix or implement `assignMiner()`.
- [ ] Refinery inspect panel: "Assign Miner" when idle miners exist.

### Milestone 5 — Dyson pause on queue
- [ ] `DysonService`: skip production tick when `buildQueue.length > 0`.
- [ ] HUD: "Paused" indicator on Dyson display.

### Milestone 6 — Placeholder assets
- [ ] Generate `factory.svg`, `mass-driver.svg`, `fusion-reactor.svg` using create-placeholder-svg skill.

### Milestone 7 — Verify
- [ ] All buildings appear in right-side menu.
- [ ] Can build factory, mass driver, fusion reactor.
- [ ] Skyhook limited to 1 per destination planet; orbital laser unlimited.
- [ ] "Already built" shown for all at-limit components.
- [ ] Miner can be assigned to a refinery.
- [ ] Dyson output pauses while queue is non-empty.
