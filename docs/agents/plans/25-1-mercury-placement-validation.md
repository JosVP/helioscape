# Technical Implementation Plan: Block 25-1 — Mercury Placement Validation

> **Replaces prior draft. Follows the canonical plan-template format.**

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
