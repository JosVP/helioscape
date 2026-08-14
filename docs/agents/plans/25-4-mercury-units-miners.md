# Technical Implementation Plan: Block 25-4 — Mercury Units / Miners

## 1. Architecture & Strategy

### System context

The Units tab in the Mercury sidebar is empty, the assign/unassign stubs on `BuildingInfoComponent` are placeholders, and miners have no sprites on the grid (all Block 9 stubs). Block 25-4 fills these three gaps. `MercuryMinerState` (`{ poolCount, assignments }`) already lives in `GameStateService` and is already save/load wired. Depends on Block 9. Feeds into 25-5 (upgrade multipliers on mining rate) and 25-6 (miner energy draw).

### Architecture diagram

```mermaid
graph TD
  JSON[(mercury-buildings.json\nadd miner unit entry)] -->|DataService| MBS
  GS[GameStateService\nmercuryMiners + mercuryUnitQueue] --> MBS
  MBS[MercuryBuildService\nbuildMiner / assignMiner / unassignMiner] --> GS
  SIDEBAR[MercurySidebarComponent\nUnits tab] --> MBS
  BIC[BuildingInfoComponent\nassign/unassign buttons] --> MBS
  GRID[MercuryGridComponent\nminer sprites at mining locations] --> GS
```

### Key design decisions

- **Separate `mercuryUnitQueue`** signal in `GameStateService` — does not mix with the orbital component queue (`mercuryBuildQueue`). Keeps the two build pipelines independent and the `queue-bar` display unaffected.
- **Miner as JSON entry** with `category: "units"` in `mercury-buildings.json`. `filteredBuildings` in the sidebar already filters by `activeTab`, so returning units is just adding the category filter branch.
- **Economy tick**: `MercuryBuildService.processYear()` ticks both queues. Miner output is computed from `assignments × oreRatios × miningRate` and applied to `mercuryResources` each year.
- **Sprites**: drawn in the existing RAF loop. For each `(slotId, count)` pair in `mercuryMiners().assignments`, find the mining location tile position via `miningBySlotId`, call `toScreen()`, draw a small amber circle + count badge. Load `miner.svg` placeholder via `imageCache` with a fallback circle.
- **Capacity** added as `"capacity": 3` to each `miningLocations` entry in `mercury-map.json` (default 3 if absent).

### Data flow

`buildMiner()` validates cost from `mercuryAvailableResources()`, deducts, enqueues to `mercuryUnitQueue`. On completion, `gameState.completeMinerBuild()` increments `poolCount`. `assignMiner(slotId)` decrements `poolCount`, increments `assignments[slotId]`. `processYear()` applies miner output to resources.

### Patterns & conventions

- Logic in service; components call methods and read signals.
- RAF reads `mercuryMiners()` once into a local at frame top.
- Sprite image loaded once into `imageCache` in `ngAfterViewInit`; disposed in `ngOnDestroy`.
- Content (cost, rate, capacity) from JSON. No magic numbers.

---

## 2. Subtasks

### Milestone 1 — Data

- [ ] `public/data/mercury-buildings.json` — add miner unit entry: `{ id: "miner", category: "units", cost, energyDrawGw: 1, buildTimeYears: 2, effects: [{ type: "mining_rate", rate: 2 }], footprint: [], ... }`.
- [ ] `public/data/mercury-map.json` — add `"capacity": 3` to each `miningLocations` entry.

### Milestone 2 — Models & state

- [ ] `src/app/core/models/mercury.model.ts` — add `MercuryUnitQueueEntry: { unitId: string; progressYears: number; totalYears: number }`.
- [ ] `src/app/core/services/game-state.service.ts` — add `private readonly _mercuryUnitQueue = signal<MercuryUnitQueueEntry[]>([])`. Expose readonly. Add mutation methods: `enqueueUnit`, `advanceUnitQueueProgress`, `shiftUnitQueue`, `completeMinerBuild` (increments `poolCount`), `assignMiner(slotId)`, `unassignMiner(slotId)`. Include `mercuryUnitQueue` in save/load serialisation.

### Milestone 3 — Service logic

- [ ] `src/app/core/systems/mercury-build.service.ts` — add `buildMiner(): boolean` (validate cost from `mercuryAvailableResources()`, deduct, enqueue). Add `assignMiner(slotId: string): boolean` (poolCount > 0 AND count < capacity → mutate state). Add `unassignMiner(slotId: string): boolean`. Extend `processYear()` to tick `mercuryUnitQueue` head and apply miner resource output via `computeMinerResourceOutput()`.
- [ ] `src/app/core/systems/mercury-build.service.ts` — `computeMinerResourceOutput(): Partial<ResourceStore>`: iterate `mercuryMiners().assignments`, look up ore ratios from `miningBySlotId`, multiply by miner `miningRate` from JSON × count.
- [ ] `src/app/core/systems/mercury-build.service.spec.ts` — tests: build miner (happy path + insufficient resources), assign (happy + pool empty + capacity full), unassign, resource output computation.

### Milestone 4 — Units tab UI

- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` — extend `filteredBuildings` to return miner entries when `activeTab === 'units'`. Add `buildUnit(unitId: string)` calling `mercuryBuild.buildMiner()`. Add `readonly minerPoolCount = computed(() => this.gameState.mercuryMiners().poolCount)`.
- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` — Units tab: miner card with name, cost, build time, pool count. "Build" button (disabled when insufficient resources).

### Milestone 5 — Assign/unassign UI

- [ ] `src/app/features/mercury/mercury-hud/building-info/building-info.component.ts` — replace assign/unassign stubs with real calls to `mercuryBuild.assignMiner(slotId())` / `unassignMiner(slotId())`.
- [ ] `src/app/features/mercury/mercury-hud/building-info/building-info.component.html` — show "Assign Miner" button (disabled when `minerPoolCount() === 0`) and "Unassign" button (disabled when `assignedMiners() === 0`).

### Milestone 6 — Miner sprites on grid

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — in `ngAfterViewInit`: load `assets/ai/svg/buildings/miner.svg` into `imageCache.get('miner')`. In `drawFrame()`: read `mercuryMiners()` into local. For each `(slotId, count)`, look up `miningBySlotId`, get tile, call `toScreen()`, draw amber circle (radius 6 px) + white count label. Use cached image if loaded; fallback to circle.

---

## 3. Assets

- [ ] `public/assets/ai/svg/buildings/miner.svg` — unit sprite, `viewBox 0 0 32 32`, circle + hard-hat silhouette, amber on dark, `<!-- PLACEHOLDER -->` label — generate via `create-placeholder-svg`.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- `assignments[slotId]` can be undefined (not yet assigned); always coerce with `?? 0`.
- Mining location `capacity` is required in current JSON data; validation should reject missing values.
- Miner `footprint: []` means no tile check in `validatePlacement()` (handled by 25-1's zero-tile branch).
- `processYear()` already processes the orbital queue; adding a second queue tick must not double-tick when called twice in a single year.

### Save/load

`mercuryUnitQueue` added to save payload. `mercuryMiners` already serialised — verify it includes `assignments` dictionary. On load, miner sprites are re-drawn immediately from state.

### Memory & performance

Sprite image loaded once, reused every frame. `miningBySlotId` map already built in the grid; the service has its own slot map. No per-frame allocations for miner rendering.

### Accessibility & motion

Assign/unassign buttons need `aria-label` including the mining location name so screen readers convey context.

---

## 5. Out of scope / deferred

- Upgrade multipliers on mining rate → **25-5**.
- Miner energy draw wired into power model → **25-6**.
- Miner idle/working animation → future polish (derive from `assignments` state if added).

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes — `mercury-build.service.spec.ts` miner cases green
- [ ] Units tab shows miner card with cost and pool count
- [ ] Build miner → pool count increments after build time
- [ ] Assign miner at a mining location → pool count decrements, count badge appears on grid tile
- [ ] Advance years → mercury resources increase proportionally to miner output
- [ ] Attempt assign with empty pool → button disabled
- [ ] Ask the user to playtest miner build and assign flow

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md`
- Prompt block: `docs/agents/prompts/25-4-mercury-units-miners.txt`
- Data: `public/data/mercury-buildings.json`, `public/data/mercury-map.json`

**Prompt block**: 25-4  
**Date**: 2026-07-04  
**Scope**: Units tab (build miners), assign/unassign to mining locations, miner sprites on the grid.  
**Depends on**: Block 9 (grid RAF loop + image cache), 09-6 (MercuryMinerState already in GameStateService).  
**Depended on by**: 25-5 (miners feed draw into energy/upgrade pipeline), 25-6 (miner energy draw).

---

## 1. Goal

Three gaps:
1. **Units tab is empty** — no UI to build miners.
2. **Assign/unassign is stubbed** — `BuildingInfoComponent` has the stub; needs real implementation.
3. **Miner sprites absent** — no visual on the isometric grid.

---

## 2. Architecture

```mermaid
graph TD
  JSON[(mercury-buildings.json\nadd miner unit entry)] -->|DataService| MBS
  GS[GameStateService\nmercuryMiners: { poolCount, assignments }] --> MBS
  MBS[MercuryBuildService\nbuildMiner / assignMiner / unassignMiner] --> GS
  SIDEBAR[MercurySidebarComponent\nUnits tab — list + build button] --> MBS
  BIC[BuildingInfoComponent\nassign/unassign buttons on mining-location panel] --> MBS
  GRID[MercuryGridComponent\nrender miner sprites at assigned locations] --> GS
```

### Key design decisions

- **`MercuryMinerState`** already exists in `GameStateService`: `{ poolCount: number; assignments: Record<slotId, number> }`. It is already saved/loaded. No new state shape needed.
- **Build a miner** → `MercuryBuildService.buildMiner()`: validates cost (from JSON), deducts resources, enqueues a `MercuryGridQueueEntry` (a new separate queue signal from the orbital component queue, or reuse a unified queue with a `type` discriminator — prefer a new `mercuryUnitQueue` signal to avoid mixing orbital + local build logic).
- **On completion** → `gameState.completeMinerBuild()`: increments `mercuryMiners.poolCount`.
- **Assign** → `MercuryBuildService.assignMiner(slotId)`: `poolCount > 0` AND `assignments[slotId] < location.capacity` → decrement poolCount, increment assignments[slotId].
- **Unassign** → `MercuryBuildService.unassignMiner(slotId)`: reverse. Both pure mutations via `GameStateService`.
- **Resource output**: each assigned miner at a location contributes `miningRate * oreRatios` per game year. Wire into `GameStateService`'s per-year resource tick (likely in `GameLoopService` or a dedicated mercury economy effect). Use the `miningRate` field from the miner JSON entry.
- **Sprites**: drawn in the RAF loop on the grid. Read `mercuryMiners().assignments` once into a local at frame top. For each `(slotId, count)` entry, find the mining location's tile position via the `miningBySlotId` map, call `toScreen()`, draw a small circle (or placeholder SVG image from `imageCache`) per miner count. Keep it cheap — no per-miner sprite stacking for > 1 miner; show a count badge.

---

## 3. Files changed

### `public/data/mercury-buildings.json` (edit)
- Add a miner unit entry (category `"units"`):
```json
{
  "id": "miner",
  "displayName": "Miner",
  "description": "We deploy a mining crew to extract ore from a designated location.",
  "category": "units",
  "cost": { "commonOre": 5, "rareMetals": 2, "polarVolatiles": 0 },
  "energyDrawGw": 1,
  "buildTimeYears": 2,
  "repeatable": true,
  "maxInstances": null,
  "unlockCondition": null,
  "placementRule": null,
  "allowedSlotType": null,
  "footprint": [],
  "effects": [{ "type": "mining_rate", "rate": 2 }]
}
```

### `src/app/core/models/mercury.model.ts` (edit/create)
- Add `MercuryUnitQueueEntry: { unitId: string; progressYears: number; totalYears: number }`.

### `src/app/core/services/game-state.service.ts` (edit)
- Add `private readonly _mercuryUnitQueue = signal<MercuryUnitQueueEntry[]>([])`.
- Expose `readonly mercuryUnitQueue = this._mercuryUnitQueue.asReadonly()`.
- Add mutation methods: `enqueueUnit(entry)`, `advanceUnitQueueProgress()`, `shiftUnitQueue()`, `completeMinerBuild()` (increments `_mercuryMiners.poolCount`), `assignMiner(slotId)`, `unassignMiner(slotId)`.
- Include `mercuryUnitQueue` and `mercuryMiners` in save/load serialisation (already for miners — verify; add unit queue).

### `src/app/core/systems/mercury-build.service.ts` (edit)
- Add `buildMiner(): boolean`: validate cost, deduct, enqueue to `mercuryUnitQueue`.
- Add `assignMiner(slotId: string): boolean` and `unassignMiner(slotId: string): boolean`.
- Add per-year tick for unit queue (parallel to component queue): in existing `processYear()`, also tick `mercuryUnitQueue` head.
- Add `computeMinerResourceOutput()`: returns `Record<resourceId, number>` for the economy tick.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` (edit)
- `filteredBuildings` computed already filters by `activeTab`. Extend to return miner entry when `activeTab === 'units'`.
- Add `buildUnit(unitId: string)`: calls `this.mercuryBuild.buildMiner()`.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` (edit)
- Units tab: show miner card (name, cost, build time, current pool count), "Build" button.

### `src/app/features/mercury/mercury-hud/building-info/building-info.component.ts` (edit)
- Replace the assign/unassign stubs with real calls: `mercuryBuild.assignMiner(slotId())` / `unassignMiner(slotId())`. Buttons disabled when poolCount = 0 (assign) or assignments = 0 (unassign).

### `src/app/features/mercury/mercury-hud/building-info/building-info.component.html` (edit)
- Show "Assign Miner" (disabled when poolCount=0) and "Unassign" (disabled when 0 assigned) buttons on mining-location panels.

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- In `drawFrame()`: read `mercuryMiners()` into a local. For each `(slotId, count)` in assignments, look up `miningBySlotId.get(slotId)`, find the slot position, call `toScreen()`, draw a small filled circle (radius 6 px) in amber (`#ffcc44`) with a white count label. Load a `miner-sprite.svg` placeholder via `imageCache` if desired — fallback to the circle if image not yet loaded.

---

## 4. Economy wiring

Miner output ticks per game year. The cleanest place is an `effect()` in `MercuryBuildService` (or a dedicated `MercuryEconomyService` if the logic grows). For now, extend `processYear()`:
```ts
const minerOutput = this.computeMinerResourceOutput();
if (Object.values(minerOutput).some(v => v > 0)) {
  this.gameState.updateMercuryResources(minerOutput);
}
```
`computeMinerResourceOutput()` iterates `mercuryMiners().assignments` × mining location ore ratios × miner `miningRate` from JSON.

---

## 5. Assets

- **Placeholder miner sprite**: `public/assets/ai/svg/buildings/miner.svg` — a simple circle with a hard-hat silhouette, 32×32, obvious placeholder, `<!-- PLACEHOLDER -->` comment. Generate via `create-placeholder-svg` skill.

---

## 6. Gaps & decisions

| Gap | Decision |
|---|---|
| Mining location `capacity` not in `mercury-map.json` | Add `"capacity": 3` to each `miningLocations` entry. Default to 3 if absent. |
| Multiple miner types in future | `category: "units"` in JSON; `filteredBuildings` returns all units when tab = units. No hardcoding. |
| Miner queue separate from orbital component queue | Separate signal (`mercuryUnitQueue`) keeps the two concerns independent and avoids polluting the orbital queue display in `queue-bar`. |
