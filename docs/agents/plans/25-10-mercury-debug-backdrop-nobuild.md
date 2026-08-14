# Technical Implementation Plan: Block 25-10 — Mercury Debug Tile Layer, SVG Backdrop & No-Build Tiles

## 1. Architecture & Strategy

### System context

Three visual/debug gaps in the Mercury grid (Block 9): no way to inspect the tile grid during development, no backdrop art (the map looks abstract), and no-build terrain has no visual representation or validation rule. Block 25-10 adds a DebugService-gated overlay, a large placeholder SVG backdrop aligned to the isometric projection, and a `noBuild` flag that plugs into `validatePlacement()` from 25-1. Depends on Block 15 (DebugService) and Block 9 (grid canvas).

### Architecture diagram

```mermaid
graph TD
  DBG[DebugService\ndebugEnabled signal] --> GRID
  JSON[(mercury-map.json\nnoBuildZones rect array)] --> DS[DataService] --> GRID
  DS --> MBS[MercuryBuildService\n_isNoBuild() set]
  GRID[MercuryGridComponent\nlayers: backdrop → tiles → no-build → buildings → debug] --> CANVAS
  SVG[(assets/ai/svg/mercury-surface-backdrop.svg\nplaceholder)] --> GRID
```

### Key design decisions

- **Debug overlay** strictly gated by `DebugService.debugEnabled()` read once into a local at the top of `drawFrame()`. Never visible in production. Shows tile coords, slot type, reserved/occupied/no-build dots per tile.
- **SVG backdrop** loaded as a single `HTMLImageElement` in `ngAfterViewInit` into `imageCache` under key `'__backdrop'`. Drawn in `drawFrame()` before the tile loop, inside the same pan/scale `ctx.save()` transform so it pans/zooms with the grid. On destroy: `imageCache.delete('__backdrop')`.
- **No-build tiles**: add `"noBuildZones": [{ colMin, colMax, rowMin, rowMax }]` to `mercury-map.json` (plus optional `"noBuild": true` on individual named slots). `MercuryBuildService` builds a `Set<string>` of `"col,row"` positions in its constructor from these zones. `validatePlacement()` calls `_isNoBuild(col, row)` for each footprint tile → returns `'no_build'` reason. Rendered with a diagonal-stripe cue on the grid.
- **Visual cue** for no-build tiles: drawn as a separate pass after terrain, before buildings — a few `rgba(180,0,0,0.15)` diagonal lines per tile.

### Data flow

No new mutable state. The no-build `Set` is built once at service construction from `DataService`. The backdrop image is loaded once. Debug mode is derived from `DebugService`. All are read-only at render time.

### Patterns & conventions

- Backdrop image loaded once, disposed in `ngOnDestroy` (`imageCache.delete`).
- Debug overlay inside `if (isDebug)` guard — zero overhead when off.
- No-build zone derivation in `MercuryBuildService` constructor; not recomputed per frame.
- Tile visual cue uses tokens for the no-build colour (`--color-mercury-no-build`).

---

## 2. Subtasks

### Milestone 1 — Data

- [ ] `public/data/mercury-map.json` — add top-level `"noBuildZones": [{ "colMin": 61, "colMax": 67, "rowMin": 90, "rowMax": 95 }]` (matches existing `craterOverrides`). Add `"noBuild": true` to any named slot entries that should not be built on.

### Milestone 2 — No-build validation hook

- [ ] `src/app/core/systems/mercury-build.service.ts` — in constructor: read `DataService.getMercuryNoBuildZones()` (or parse `mercury-map.json` directly), build `private readonly _noBuildSet: Set<string>`. Implement `private _isNoBuild(col: number, row: number): boolean`. In `validatePlacement()`: for each footprint tile, call `_isNoBuild(col, row)` → return `{ valid: false, reason: 'no_build', ... }` if true. (`PlacementReason` already includes `'no_build'` from 25-1.)
- [ ] `src/app/core/services/data.service.ts` — add `getMercuryNoBuildZones(): Array<{ colMin: number; colMax: number; rowMin: number; rowMax: number }>` reading the `noBuildZones` field from `mercury-map.json`.

### Milestone 3 — Tokens

- [ ] `src/styles/tokens.scss` — add `--color-mercury-no-build: rgba(180, 0, 0, 0.15)` if not already present.

### Milestone 4 — No-build visual cue

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — add `private drawNoBuildOverlay(noBuildSet: Set<string>): void`. For each tile in the visible viewport, check `noBuildSet.has("${col},${row}")`. If true: `ctx.save()`, clip to tile diamond, draw 2–3 diagonal lines in `var(--color-mercury-no-build)`. Called in `drawFrame()` after terrain pass, before buildings.

### Milestone 5 — SVG backdrop

- [ ] `public/assets/ai/svg/mercury-surface-backdrop.svg` — placeholder generated via `create-placeholder-svg`: 4096×2048 px, grey cratered base, two polar darkening bands (top/bottom 25% height), 3–4 crater ring ellipses, `<!-- PLACEHOLDER — MERCURY SURFACE BACKDROP -->` comment, dashed border + label. Sized to span the full isometric map extent.
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — in `ngAfterViewInit`: `const img = new Image(); img.src = 'assets/ai/svg/mercury-surface-backdrop.svg'; this.imageCache.set('__backdrop', img)`. In `drawFrame()` (before tile loop, after `ctx.save()` + transform): `const backdrop = this.imageCache.get('__backdrop'); if (backdrop?.complete) ctx.drawImage(backdrop, -backdropW/2, 0, backdropW, backdropH)` where `backdropW = 128 * TILE_W * SCALE_X`, `backdropH = 128 * TILE_H + ORIGIN_Y`.
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — in `ngOnDestroy`: `this.imageCache.delete('__backdrop')`.

### Milestone 6 — Debug overlay

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — inject `DebugService`. In `drawFrame()`: read `isDebug = debugService.debugEnabled()` into local. After buildings pass: `if (isDebug) this.drawDebugOverlay(noBuildSet, buildings)`.
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — implement `private drawDebugOverlay(noBuildSet, buildings): void`: for each visible tile, draw semi-transparent text label (`ctx.font = '8px monospace'`, `ctx.fillText("${col},${row}", x, y)`). Draw coloured dots for slot type, `noBuild`, occupied. Font/colour from tokens where applicable.

---

## 3. Assets

- [ ] `public/assets/ai/svg/mercury-surface-backdrop.svg` — Mercury surface backdrop, `viewBox 0 0 4096 2048`, grey cratered terrain with polar bands, obvious placeholder — `create-placeholder-svg`.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- Backdrop `img.complete` may be false on the first few frames (async load). Guard with `if (backdrop?.complete)` before drawing — the grid background fill (`#1a1520`) shows until the image loads.
- Debug overlay text overlapping at large zoom-out: only draw text for tiles that are ≥ 4 px wide on screen (compute from `SCALE_X` + zoom factor). Skip text for smaller tiles.
- `_noBuildSet` built once in constructor. If `DataService` loads asynchronously (post-constructor), build the set in the first `effect()` tick instead.
- No-build zones overlap with existing `craterOverrides` — that is intentional. `craterOverrides` drives terrain colour; `noBuildZones` drives placement restriction. They may overlap.

### Save/load

No new mutable state. No-build set and backdrop are derived from data/assets.

### Memory & performance

Backdrop image decoded once by the browser. At 4096×2048 this is ~32 MB in memory — acceptable for a desktop Tauri app. If browser memory is a concern, use a lower-res placeholder (1024×512).

Debug overlay draws up to ~2800 visible tiles worth of text (44×64 inner zone). Only active when `debugEnabled` — zero cost in production.

### Accessibility & motion

No-build visual cue uses pattern lines (not colour-only) for colorblind accessibility. Backdrop is purely decorative — `aria-hidden` on any wrapper element if needed.

---

## 5. Out of scope / deferred

- Real Mercury surface art (backdrop) — placeholder only; art is a production asset task.
- Debug overlay keyboard shortcut (Block 15's `DebugService` owns the toggle UI).
- No-build tile pathfinding for units (25-4 miners) — future feature.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] Backdrop SVG visible beneath the tile grid; pans and zooms with the map
- [ ] Crater area (rows 90–95, cols 61–67) shows diagonal-stripe no-build cue
- [ ] Attempting to place a building on a no-build tile → red footprint + "cannot build here" announcement
- [ ] Enable debug mode → tile coordinate labels, slot type dots, no-build markers overlay appears
- [ ] Disable debug mode → overlay disappears, no performance impact
- [ ] Ask the user to playtest no-build placement rejection and debug overlay

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md` (Canvas components, isometric utils)
- Prompt block: `docs/agents/prompts/25-10-mercury-debug-backdrop-nobuild.txt`
- Depends on: Block 15 (DebugService), 25-1 (`PlacementReason.no_build`)
- Data: `public/data/mercury-map.json` (`noBuildZones`)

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
  SVG[(public/assets/ai/svg/mercury-surface-backdrop.svg\nplaceholder)] --> GRID
```

### Key design decisions

#### Debug overlay
- **DebugService** already exists (Block 15). `MercuryGridComponent` injects it and reads `debugService.debugEnabled()` once into a local at the top of `drawFrame()`.
- When enabled, draw a second pass after buildings: for each visible tile, render a small semi-transparent text label (`ctx.fillText`) showing `col,row`, the slot type (or terrain type), and coloured dots for reserved / occupied / no-build states.
- **Never shown in production** — the guard is `if (!isDebug) return` inside `drawDebugOverlay()`.
- Colour-code: slot type text in SLOT_TINTS colours; `noBuild` tiles get a red `✕` marker.

#### SVG backdrop
- A **single `<img>` element** loaded as an `HTMLImageElement` in `ngAfterViewInit` via `new Image()`, src = `assets/ai/svg/mercury-surface-backdrop.svg`. Stored in `imageCache` as `'__backdrop'`.
- Drawn in `drawFrame()` **before** the tile loop: `ctx.drawImage(backdropImg, -(backdropW/2), 0, backdropW, backdropH)` where `backdropW = GRID_COLS * TILE_W` and `backdropH = GRID_ROWS * TILE_H + ORIGIN_Y`. Applied after `ctx.save()` + pan/scale transform so it pans/zooms with the grid.
- On destroy: `this.imageCache.delete('__backdrop')` (image is GC'd automatically; no GPU resource to dispose for `<img>`).
- Generated as a placeholder SVG at `public/assets/ai/svg/mercury-surface-backdrop.svg` via `create-placeholder-svg` skill: 8192×4096 px, grey base, crater rings, polar darkening bands, "PLACEHOLDER MERCURY SURFACE" label.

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

### `public/assets/ai/svg/mercury-surface-backdrop.svg` (new — placeholder)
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

- `public/assets/ai/svg/mercury-surface-backdrop.svg` — placeholder generated via `create-placeholder-svg`.
