# Technical Implementation Plan: Block 25-10 — Mercury Debug Tile Layer, SVG Backdrop & No-Build Tiles

**Prompt block**: 25-10  
**Date**: 2026-07-04  
**Scope**: Debug tile-layer overlay (DebugService-gated), large SVG map backdrop, no-build tile flag.  
**Depends on**: Block 15 (DebugService), Block 9 (mercury grid canvas + isometric utils).  
**Depended on by**: 25-1 (`validatePlacement` must reject `noBuild` tiles — the flag is added here).

---

## 1. Goal

Three additions:
1. **Debug overlay**: tile coordinates + slot types + reserved/occupied/no-build flags, toggled via DebugService.
2. **SVG backdrop**: a large placeholder SVG of the Mercury surface, aligned to the isometric projection, pans/zooms with the grid.
3. **No-build tiles**: a `noBuild: boolean` flag per tile/slot in `mercury-map.json`; placement validation rejects them; rendered with a visual cue.

---

## 2. Architecture

```mermaid
graph TD
  DBG[DebugService\ndebugEnabled signal] --> GRID
  JSON[(mercury-map.json\nnoBuild flag on slots + terrain)] --> DS[DataService] --> GRID
  GRID[MercuryGridComponent\nlayers: backdrop → tiles → buildings → debug overlay] --> CANVAS
  SVG[(public/assets/svg/mercury-surface-backdrop.svg\nplaceholder)] --> GRID
```

### Key design decisions

#### Debug overlay
- **DebugService** already exists (Block 15). `MercuryGridComponent` injects it and reads `debugService.debugEnabled()` once into a local at the top of `drawFrame()`.
- When enabled, draw a second pass after buildings: for each visible tile, render a small semi-transparent text label (`ctx.fillText`) showing `col,row`, the slot type (or terrain type), and coloured dots for reserved / occupied / no-build states.
- **Never shown in production** — the guard is `if (!isDebug) return` inside `drawDebugOverlay()`.
- Colour-code: slot type text in SLOT_TINTS colours; `noBuild` tiles get a red `✕` marker.

#### SVG backdrop
- A **single `<img>` element** loaded as an `HTMLImageElement` in `ngAfterViewInit` via `new Image()`, src = `assets/svg/mercury-surface-backdrop.svg`. Stored in `imageCache` as `'__backdrop'`.
- Drawn in `drawFrame()` **before** the tile loop: `ctx.drawImage(backdropImg, -(backdropW/2), 0, backdropW, backdropH)` where `backdropW = GRID_COLS * TILE_W` and `backdropH = GRID_ROWS * TILE_H + ORIGIN_Y`. Applied after `ctx.save()` + pan/scale transform so it pans/zooms with the grid.
- On destroy: `this.imageCache.delete('__backdrop')` (image is GC'd automatically; no GPU resource to dispose for `<img>`).
- Generated as a placeholder SVG at `public/assets/svg/mercury-surface-backdrop.svg` via `create-placeholder-svg` skill: 8192×4096 px, grey base, crater rings, polar darkening bands, "PLACEHOLDER MERCURY SURFACE" label.

#### No-build tiles
- Add `"noBuild": true` to specific slots/terrain rows in `mercury-map.json`. Example: the deep crater shadow tiles (crater override area).
- `DataService.getMercurySlotByPos()` (or the slot lookup map in `MercuryBuildService`) exposes the flag.
- `validatePlacement()` in `MercuryBuildService`: if any footprint tile is `noBuild`, return `{ valid: false, reason: 'no_build', ... }`.
- Visual cue in `drawFrame()`: `noBuild` tiles get a subtle cross-hatch overlay (a few diagonal lines in `rgba(180,0,0,0.15)`). Draw as a thin pass after the terrain base but before buildings.
- `noBuild` can also apply to terrain (not just named slots) via a `terrainRules`-level flag or a `noBuildRows` array in `mercury-map.json`.

---

## 3. Files changed

### `public/data/mercury-map.json` (edit)
- Add `"noBuild": true` to the deep crater slots/rows:
  ```json
  "noBuildZones": [
    { "colMin": 61, "colMax": 67, "rowMin": 90, "rowMax": 95 }
  ]
  ```
  (Matches the existing `craterOverrides`.) The grid derives no-build from this zone list at build time.
- Add `"noBuild": true` flag directly on any named slot entries that should not be built on.

### `src/app/core/services/data.service.ts` (edit, minimal)
- Expose `getMercuryNoBuildZones(): Array<{colMin,colMax,rowMin,rowMax}>`.

### `src/app/core/systems/mercury-build.service.ts` (edit)
- Build a `Set<string>` of `"col,row"` no-build positions in constructor/`ngOnInit` from `DataService.getMercuryNoBuildZones()`.
- Add `isNoBuild(col, row): boolean` private helper.
- In `validatePlacement()`: for each footprint tile, call `isNoBuild(col, row)` → `'no_build'` reason.

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- Inject `DebugService`.
- In `drawFrame()`, read `debugEnabled` into local.
- Add `private drawBackdrop(): void` — draws `imageCache.get('__backdrop')` if loaded.
- Add `private drawNoBuildOverlay(noBuildPositions: Set<string>): void` — for each tile in `noBuildPositions`, draw diagonal-stripe fill using `ctx.createPattern` or a simple `lineTo` sequence.
- Add `private drawDebugOverlay(): void` — for each visible tile, `ctx.fillText(...)` with coord + slot info.
- In `ngAfterViewInit`: load backdrop image into `imageCache`.
- In `drawFrame()` call order: `drawBackdrop()` → tile loop → buildings → `drawNoBuildOverlay()` → `if (isDebug) drawDebugOverlay()`.

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit, import)
- Import `DebugService` from `src/app/core/services/debug.service.ts` (or wherever Block 15 placed it). Read `debugService.debugEnabled()`.

### `public/assets/svg/mercury-surface-backdrop.svg` (new — placeholder)
- Generated via `create-placeholder-svg`.
- Size: 8192×4096 (the full isometric canvas extent). Viewport matches the isometric diamond footprint.
- Contents: light-grey cratered base; two darker polar bands (top/bottom ~30% height); 3–4 crater ring shapes; "PLACEHOLDER — MERCURY SURFACE" text centred; dashed border; `<!-- PLACEHOLDER -->` comment.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| Backdrop SVG too large for browser to decode? | `8192×4096` is within browser limits. If performance is a concern, use a lower-res `2048×1024` placeholder (the game art will replace it anyway). Document the intended production size. |
| Debug overlay text overlapping at small zoom | Only draw text for tiles within the visible viewport (screen rect culling already done in the tile loop). At zoom-out, reduce font size or skip text for off-screen tiles. |
| `noBuild` terrain vs named slots | Two mechanisms: `noBuildZones` (rect ranges) for terrain, `"noBuild": true` on named slots. Both feed the same `isNoBuild()` lookup. |
| DebugService module location | Block 15 placed it in `src/app/core/services/debug.service.ts`. Verify path before importing. |

---

## 5. Assets

- `public/assets/svg/mercury-surface-backdrop.svg` — placeholder generated via `create-placeholder-svg`.
