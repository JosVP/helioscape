# Technical Implementation Plan: Block 25-4 — Mercury Units / Miners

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

- **Placeholder miner sprite**: `public/assets/svg/buildings/miner.svg` — a simple circle with a hard-hat silhouette, 32×32, obvious placeholder, `<!-- PLACEHOLDER -->` comment. Generate via `create-placeholder-svg` skill.

---

## 6. Gaps & decisions

| Gap | Decision |
|---|---|
| Mining location `capacity` not in `mercury-map.json` | Add `"capacity": 3` to each `miningLocations` entry. Default to 3 if absent. |
| Multiple miner types in future | `category: "units"` in JSON; `filteredBuildings` returns all units when tab = units. No hardcoding. |
| Miner queue separate from orbital component queue | Separate signal (`mercuryUnitQueue`) keeps the two concerns independent and avoids polluting the orbital queue display in `queue-bar`. |
