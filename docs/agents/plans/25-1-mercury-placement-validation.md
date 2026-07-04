# Technical Implementation Plan: Block 25-1 — Mercury Placement Validation

## 1. Architecture & Strategy

### System context

Three placement bugs in the Mercury grid (Block 9): buildings ignore slot-type rules, multi-tile footprints are treated as 1 tile, and materials are only checked at queue-insert not at placement. All three are fixed by adding a single pure `validatePlacement()` function to `MercuryBuildService` — the grid component calls it for the hover preview and on click. No logic moves into the component. Sits at Block 25-1; its `ignoreCost` parameter is the seam used by 25-8 (starting-build flow), and its `'no_build'` reason is populated by 25-10.

### Architecture diagram

```mermaid
graph TD
  JSON[(mercury-buildings.json)] -->|footprint, cost, allowedSlotType| DS
  JSON2[(mercury-map.json)] -->|slots: slotType| DS
  DS[DataService] --> MBS
  GS[GameStateService\nmercuryBuildings, mercuryResources] --> MBS
  MBS[MercuryBuildService\nvalidatePlacement() — pure] -->|PlacementResult| GRID
  GRID[MercuryGridComponent\npreview overlay + onClick] -->|reads signals once per frame| CANVAS
```

### Key design decisions

- **`validatePlacement(buildingId, col, row, ignoreCost?)`** is a pure synchronous method on `MercuryBuildService`. Returns `PlacementResult`. No side effects. Called by the grid every RAF frame (preview) and again on click (gate before placement).
- **`PlacementReason`** union: `'wrong_slot_type' | 'occupied' | 'out_of_bounds' | 'insufficient_materials' | 'no_build'`. `'no_build'` populated later by 25-10; the hook must exist now.
- **Footprint** computed from `building.footprint` (`[dx,dy][]` in JSON) mapped to absolute `[col+dx, row+dr]` tiles. The `DEFAULT_FOOTPRINT` constant in the grid becomes a fallback only.
- **Slot lookup performance**: pre-build a `Map<string, MercurySlot>` keyed `"${col},${row}"` in `MercuryBuildService` constructor — same pattern the grid already uses. Avoids a linear scan per frame.
- **`reserved` in map.json** is a zone-designation marker, not an occupancy flag. Occupancy is determined by iterating `mercuryBuildings()`. Build a `Set<string>` of occupied `"col,row"` keys inside `validatePlacement()` from placed buildings + their footprints.
- **`allowedSlotType: null`** means any terrain tile is valid (no slot required); skip the slot-type check.

### Data flow

`validatePlacement()` reads `gameState.mercuryBuildings()` and `gameState.mercuryResources()` (or `mercuryAvailableResources()` once 25-9 lands) synchronously. The grid stores the result in a frame-local variable — never in a signal — to avoid per-frame signal writes.

### Patterns & conventions

- Logic in service; component reads state and calls service.
- RAF reads signals once into locals at the top of `drawFrame()`. `validatePlacement()` result is a local variable, not a signal.
- Content (footprint, cost, slot type) from JSON. No magic numbers in the service.
- Cleanup: no new listeners or resources added here.

---

## 2. Subtasks

### Milestone 1 — Models & types

- [ ] `src/app/core/models/mercury.model.ts` — add `PlacementReason` union and `PlacementResult` interface `{ valid: boolean; reason: PlacementReason | null; footprintTiles: Array<[number,number]> }`. Export from `core/models/index.ts`.

### Milestone 2 — Service validation logic

- [ ] `src/app/core/systems/mercury-build.service.ts` — build private `_slotByPos: Map<string, MercurySlot>` in constructor from `DataService.getMercuryMapData()`. Add `validatePlacement(buildingId, anchorCol, anchorRow, ignoreCost = false): PlacementResult`:
  1. Fetch building def; return invalid if not found.
  2. Compute footprint tiles from `building.footprint.map(([dc,dr]) => [anchorCol+dc, anchorRow+dr])`.
  3. Per tile: `isInBounds(col, row, 128, 128)` → `out_of_bounds`.
  4. Per tile: check `_slotByPos` → if `allowedSlotType` is not null and slot missing or wrong type → `wrong_slot_type`.
  5. Build occupied set from `mercuryBuildings()` + each building's footprint. Per tile: set hit → `occupied`.
  6. Unless `ignoreCost`: check `mercuryResources()` vs `building.cost` → `insufficient_materials`.
  7. (Hook) `_isNoBuild(col, row)` → `no_build` (returns false until 25-10 populates the set).
  8. Return `{ valid: true, reason: null, footprintTiles }` on success.
- [ ] `src/app/core/systems/mercury-build.service.ts` — update existing `onClick`/placement path to call `validatePlacement()` before `gameState.placeMercuryBuilding()`. Return early if invalid.
- [ ] `src/app/core/systems/mercury-build.service.spec.ts` — unit tests: valid placement, wrong slot type, occupied tile, out-of-bounds, insufficient materials, 2×2 partial overlap, `ignoreCost = true`.

### Milestone 3 — Grid preview overlay

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — in `drawFrame()`, after signal reads: call `this._mercuryBuild.validatePlacement(selectedId, hoverTile.col, hoverTile.row)` once into a local `placementResult`. Replace the existing single-tile hover highlight with a footprint loop: iterate `placementResult.footprintTiles`, call `toScreen()`, draw `drawTileDiamond()` with fill `rgba(0,255,100,0.35)` (valid) or `rgba(255,60,60,0.35)` (invalid).
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — in `onClick()`: re-call `validatePlacement()`. If invalid, call `this._announcementText.set(PLACEMENT_REASON_LABELS[result.reason])`. Otherwise proceed with placement.
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — add `PLACEMENT_REASON_LABELS: Record<PlacementReason, string>` constant (e.g. `wrong_slot_type` → `'Cannot place here — wrong terrain type'`).

---

## 3. Assets

None.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- Footprint partially outside the 128×128 grid: fail the whole placement (`out_of_bounds`), never allow partial.
- Buildings with `footprint: []` (units like miners): treat as 0-tile footprint, skip tile checks. Placement falls through to cost check only.
- `selectedBuildingId` is null (no selection): skip `validatePlacement()` call entirely; no preview drawn.
- Per-frame allocation: the occupied `Set<string>` built inside `validatePlacement()` is garbage-collected every frame. At 60fps with ~50 placed buildings this is acceptable. If profiling shows pressure, cache the set and invalidate on `mercuryBuildings()` change.

### Save/load

No new state. `validatePlacement()` is a pure read from existing signals. Safe.

### Memory & performance

`validatePlacement()` is called once per RAF frame (not per tile). The slot `Map` is built once in the constructor. Footprint size is bounded (≤ 4 tiles for all current buildings).

### Accessibility & motion

The placement reason string set on `_announcementText` is rendered as an ARIA live region (already wired in the grid template). Ensure the label text is complete sentences for screen readers.

---

## 5. Out of scope / deferred

- `'no_build'` tile flag and set population → **25-10**.
- Free starter-building placement (`ignoreCost = true` flow) → **25-8**.
- Power headroom as a placement reason → **25-6**.
- Reserved-material accounting (`mercuryAvailableResources`) → **25-9** (switch `validatePlacement` to read it once 25-9 lands).

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes — `mercury-build.service.spec.ts` all cases green
- [ ] Place a building on a wrong slot type → red footprint + announcement text, no placement
- [ ] Place a 2×2 building partially over an occupied tile → red footprint across all 4 tiles
- [ ] Attempt placement with zero resources → red footprint + "insufficient materials" announcement
- [ ] Valid placement → green 2×2 footprint preview, click places the building
- [ ] Ask the user to playtest building placement across all slot types

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md` (Canvas components, signal hierarchy)
- Prompt block: `docs/agents/prompts/25-1-mercury-placement-validation.txt`
- Isometric utils: `src/app/shared/utils/mercury-isometric.utils.ts`
- Data: `public/data/mercury-buildings.json`, `public/data/mercury-map.json`

**Prompt block**: 25-1  
**Date**: 2026-07-04  
**Scope**: Correct slot/footprint/materials-gated building placement on Mercury.  
**Depends on**: Blocks 9 (mercury grid), 09-6 (game-state-mercury). No earlier 25-x needed.  
**Depended on by**: 25-2 (deselect reuses placement state signal), 25-5/25-6 (materials/power feed into validation reasons), 25-8 (reuses this validation for starting-build flow), 25-10 (no-build flag plugs in here).

---

## 1. Goal

Three bugs:
1. Buildings place on wrong slot types — slot-type validation is missing or bypassed.
2. Multi-tile footprints (e.g. 2×2) treated as 1 tile — footprint not computed from JSON.
3. Materials checked only at queue insert, not at placement — the player can place unaffordable buildings.

Fix: a pure, testable `validatePlacement()` function in `MercuryBuildService` that is the single source of truth. The grid component calls it for the preview colour and on click.

---

## 2. Architecture

```mermaid
graph TD
  JSON[(mercury-buildings.json\nfootprint, cost, allowedSlotType)] -->|DataService| MBS
  JSON2[(mercury-map.json\nslots: slotType/reserved)] -->|DataService| MBS
  GS[GameStateService\nmercuryBuildings, mercuryResources] --> MBS
  MBS[MercuryBuildService\nvalidatePlacement() — pure] -->|PlacementResult| GRID
  GRID[MercuryGridComponent\npreview overlay + click handler] -->|reads signals once per frame| RENDER
```

### Key design decisions

- `validatePlacement(buildingId, col, row)` is a **pure synchronous function** on `MercuryBuildService`. It returns `{ valid: boolean; reason: PlacementReason | null; footprintTiles: [number,number][] }`. No side effects.
- `PlacementReason` is a union string literal: `'wrong_slot_type' | 'occupied' | 'reserved' | 'out_of_bounds' | 'insufficient_materials' | 'no_build'` (last used by 25-10).
- The grid reads `selectedBuildingId` (already an `input()`) + `hoverTile`. Each RAF frame it calls `validatePlacement()` once and stores the result in a local variable (NOT a signal — no per-frame allocation). It uses the result to colour the footprint preview and set `isPlacementValid`.
- The existing `onClick()` handler re-validates before calling `gameState.placeMercuryBuilding()`. No validation is duplicated in the component.
- Materials check reads `gameState.mercuryResources()` inside `validatePlacement()`. The queue-insert check in `MercuryBuildService` is kept; placement now adds a second gate.
- Footprint tiles are computed from `building.footprint` (array of `[dx,dy]` offsets from the anchor tile), not hardcoded to `[[0,0],[1,0],[0,1],[1,1]]`. The `DEFAULT_FOOTPRINT` constant in the grid is a fallback only.

---

## 3. Files changed

### `src/app/core/models/mercury.model.ts` (new or extend existing)
- Add `PlacementReason` union type.
- Add `PlacementResult` interface: `{ valid: boolean; reason: PlacementReason | null; footprintTiles: Array<[number,number]> }`.

### `src/app/core/systems/mercury-build.service.ts` (edit)
- Add `validatePlacement(buildingId: string, anchorCol: number, anchorRow: number): PlacementResult`.
  - Fetch building def from `DataService`. Return invalid if not found.
  - Compute footprint tiles: `building.footprint.map(([dc,dr]) => [anchorCol+dc, anchorRow+dr])`.
  - For each tile: check `isInBounds(col, row, 128, 128)` → `out_of_bounds`.
  - Look up slot via `DataService.getMercurySlotByPos(col, row)`.  
    - If building has `allowedSlotType` that is not `null`: slot must exist AND `slot.slotType === building.allowedSlotType` → `wrong_slot_type`.
    - If `slot.reserved` is true AND the tile is already occupied by another building → `reserved`.
  - Check all tiles not occupied by existing `mercuryBuildings()` → `occupied`.
  - Check `mercuryResources()` against `building.cost` → `insufficient_materials`.
  - Returns `{ valid: true, reason: null, footprintTiles }` on success.
- Update `onClick`/`queueGridBuilding()` to call `validatePlacement()` before placing. Return early if invalid.
- Add `DataService.getMercurySlotByPos(col, row): MercurySlot | undefined` helper (or build the map inside `MercuryBuildService.ngOnInit` for performance — see note below).

> **Performance note**: `getMercurySlotByPos` is called every RAF frame. Pre-build a `Map<string, MercurySlot>` keyed by `"${col},${row}"` inside the service constructor (same pattern as the grid already does in `ngAfterViewInit`). Expose it as a private field.

### `src/app/core/services/data.service.ts` (edit, minimal)
- Add `getMercurySlotByPos(col: number, row: number): MercurySlot | undefined` if not already present (or accept that the service builds its own lookup — prefer keeping the map in `MercuryBuildService` to avoid coupling DataService to positional queries).

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- In `drawFrame()`, after reading all signals into locals, call `this._mercuryBuild.validatePlacement(selectedId, hoverTile.col, hoverTile.row)` once. Store result in a local `placementResult`.
- Replace the existing single-tile hover highlight with **full footprint highlight**: iterate `placementResult.footprintTiles`, call `toScreen()` for each, draw diamond — green (`rgba(0,255,100,0.35)`) when `valid`, red (`rgba(255,60,60,0.35)`) when invalid.
- On `onClick()`: call `validatePlacement()` again. If invalid, call `this._announcementText.set(reasonLabel)` (map `PlacementReason` → human string) and return. Otherwise proceed with placement.
- No logic changes elsewhere in the component.

### `src/app/core/models/index.ts` (edit)
- Re-export `PlacementReason`, `PlacementResult`.

---

## 4. Starting buildings — free placement

Prompt req: "Landing pad, power cell, mining facility, factory" are free at game start (shipped from Earth). This is the **25-8 starting-build flow**; defer it entirely to that plan. For 25-1, `validatePlacement()` must accept an optional `ignoreCost = false` parameter so 25-8 can call with `ignoreCost = true` without duplicating rules.

---

## 5. Gaps & decisions

| Gap | Decision |
|---|---|
| `allowedSlotType: null` on some buildings (e.g. solar_array) | `null` means "any flat terrain tile, no slot required". Validate only bounds + occupancy; skip slot-type check. |
| `reserved: true` on slots in map.json | "reserved" in the JSON means the slot is pre-designated (not yet occupied). A building CAN be placed on a reserved slot — `reserved` here is a zone marker, not an occupancy flag. Occupancy is determined by checking `mercuryBuildings()`. |
| Footprint partially outside map | Fail the whole placement with `out_of_bounds`; don't allow partial placement. |
| Two buildings sharing footprint overlap | Check each footprint tile against `mercuryBuildings()` placed positions (iterate placed buildings + their footprints). Keep a `Set<string>` of occupied `"col,row"` keys, built from placed buildings in `validatePlacement()`. |

---

## 6. Test surface

`MercuryBuildService.validatePlacement()` is pure → easy to unit test with `vitest`:
- Valid placement on correct slot type.
- Rejected: wrong slot type, occupied tile, out-of-bounds anchor, insufficient materials.
- 2×2 footprint partially overlapping an occupied tile.
- `ignoreCost = true` bypasses materials check.

---

## 7. Assets

None needed for this block.
