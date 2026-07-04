# Technical Implementation Plan: Block 25-3 — Mercury Minimap

## 1. Architecture & Strategy

### System context

The Mercury minimap is a placeholder div (Block 9). The 128×128 map is large; the player needs an overview and a way to jump the viewport. Block 25-3 adds a canvas minimap component that (a) renders the full map scaled down and (b) is reusable inside the zone-select dialog (25-8 depends on this for spatial zone preview). Depends on the viewport pan state from `MercuryGridComponent`.

### Architecture diagram

```mermaid
graph TD
  GS[GameStateService\nmercuryBuildings] --> MINIMAP
  DS[DataService\nmercuryMapData] --> MINIMAP
  GRID[MercuryGridComponent\nviewportRect signal + jumpTo input] <-->|rect / jump| MINIMAP
  MINIMAP[MercuryMinimapComponent\ncanvas, dirty-flag redraw] --> CANVAS
  SIDEBAR[sidebar.component.html\nHUD corner] --> MINIMAP
  ZONE[MercuryZoneSelectComponent\nzone-select dialog] --> MINIMAP
```

### Key design decisions

- **Single reusable component** at `mercury-hud/minimap/`. A boolean `highlightZones = input<boolean>(false)` switches between HUD mode (show viewport rect) and zone-select mode (show starting-zone overlays, no viewport rect).
- **Dirty-flag RAF** — not a continuous loop. An `effect()` in the component watches `mercuryBuildings()` and `viewportRect()`. When either changes, it sets `_dirty = true` and schedules a single RAF frame. Cancelled on destroy.
- **`viewportRect`** is a new `computed()` signal on `MercuryGridComponent` that derives the visible tile range from `panX`, `panY`, `viewW`, `viewH` using the inverse of `toScreen()`.
- **Click-to-jump**: the minimap emits `centreOnTile = output<{ col: number; row: number }>()`. `MercuryGridComponent` gains `jumpTo = input<{ col: number; row: number } | null>(null)`; a `watchEffect` applies the corresponding pan when it changes.
- **Terrain colour** derived from `mercury-map.json` `terrainRules` + `craterOverrides` — same logic as the main grid, no new JSON fields.

### Data flow

The minimap reads `gameState.mercuryBuildings()` and `data.getMercuryMapData()` directly. The viewport rect arrives as an `input()` from the parent, avoiding a direct service dependency on the grid's internal pan state.

### Patterns & conventions

- Canvas + dirty-flag RAF; cancel on destroy. One `effect()` triggers redraws.
- `OnPush`. Logic (coordinate mapping) in a private method, not in the template.
- Tokens-only SCSS for border and background.

---

## 2. Subtasks

### Milestone 1 — Grid viewport rect signal

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — add `readonly viewportRect = computed(() => this._computeViewportRect())`. Implement `_computeViewportRect()`: use `toGrid(0, 0, panX, panY, viewW, viewH)` at corners to find the min/max visible col/row. Return `{ col: number; row: number; cols: number; rows: number }`. Expose as public readonly signal.
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — add `readonly jumpTo = input<{ col: number; row: number } | null>(null)`. Add an `effect()` that watches `jumpTo()`, computes the target pan from `toScreen()`, calls `clampPan()`.

### Milestone 2 — Minimap component

- [ ] `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` — new standalone OnPush component. Inputs: `viewportRect`, `highlightZones`. Output: `centreOnTile`. Private: `_dirty`, `_rafId`, `ctx`. Constructor `effect()` watches `gameState.mercuryBuildings()` + `viewportRect()` → calls `scheduleRedraw()`. Lifecycle: `ngAfterViewInit` (setup ctx, add click listener, initial draw), `ngOnDestroy` (cancel RAF, remove listener).
- [ ] `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` — implement `draw()`: scale factor `sx = canvasW / 128`, `sy = canvasH / 128`. Loop terrain rows (from `terrainRules` bands), fill cells. Plot slot tints (`mining_location`, `refinery`, etc.) as dots. Plot placed buildings as white rects. If `!highlightZones`: draw viewport rect outline. If `highlightZones`: draw semi-transparent zone overlays from `startingZones`.
- [ ] `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` — implement `onClick(e: MouseEvent)`: map click pixel → tile col/row → `centreOnTile.emit({ col, row })`.
- [ ] `src/app/features/mercury/mercury-hud/minimap/minimap.component.html` — `<canvas #minimapCanvas>`.
- [ ] `src/app/features/mercury/mercury-hud/minimap/minimap.component.scss` — fixed size (`200px × 120px`), `cursor: crosshair`, token border, token background.

### Milestone 3 — Wiring

- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` — replace placeholder minimap div with `<app-mercury-minimap [viewportRect]="viewportRect()" (centreOnTile)="onMinimapJump($event)">`.
- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` — inject `GameStateService`; expose `viewportRect` from grid (passed via the parent) or accept it as an `input()`.
- [ ] `src/app/features/mercury/mercury.component.ts` — wire minimap `centreOnTile` output to set a local signal, bind to grid `jumpTo` input.
- [ ] `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.html` — embed `<app-mercury-minimap [highlightZones]="true">`.

---

## 3. Assets

None — minimap uses programmatic canvas rendering.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- 128×128 grid × `fillRect` calls per redraw: at 200×120 canvas each tile is ~1.5×0.9 px. Rendering as one `fillRect` per tile is ~16 k calls. Throttled by dirty flag — acceptable. If slow, pre-render terrain to an offscreen canvas once.
- `viewportRect` must not be computed inside the RAF callback — read it from the input signal before drawing.
- Zone-select mode: no `viewportRect` input will be set (`null`). Guard with `if (!highlightZones && viewportRect)` before drawing the viewport outline.

### Save/load

No new state. Viewport rect is derived from pan state. Safe.

### Memory & performance

One canvas, one click listener — both cleaned up on destroy. `_rafId` cancelled on destroy.

### Accessibility & motion

Minimap is decorative/navigational — `aria-label="Mercury map overview"` on the canvas. Keyboard users can pan the main grid via arrow keys (existing); minimap click-to-jump is a convenience, not the only nav path.

---

## 5. Out of scope / deferred

- Drag-to-pan on the minimap (click-to-jump is sufficient for now).
- Zoom level indicator on the minimap.
- Minimap for the zone-select dialog starting-zone labels → **25-8** owns the zone-select flow.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] Minimap appears in the Mercury HUD sidebar corner
- [ ] Pan the main grid → viewport rectangle on minimap moves accordingly
- [ ] Click a point on the minimap → main grid re-centres on that location
- [ ] Place a building → minimap shows a white dot at the correct position
- [ ] Open zone-select dialog → minimap appears with zone overlays, no viewport rect
- [ ] Ask the user to playtest minimap navigation

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md` (Canvas components, cleanup)
- Prompt block: `docs/agents/prompts/25-3-mercury-minimap.txt`
- Data: `public/data/mercury-map.json` (`terrainRules`, `slots`, `startingZones`)
- Isometric utils: `src/app/shared/utils/mercury-isometric.utils.ts`

**Prompt block**: 25-3  
**Date**: 2026-07-04  
**Scope**: Minimap canvas component — main HUD corner + embedded in zone-select dialog.  
**Depends on**: Block 9 (grid viewport pan state), 09-6 (mercury game state).  
**Depended on by**: 25-8 (zone-select embeds minimap for starting-zone spatial preview).

---

## 1. Goal

Replace the placeholder minimap div with a real canvas minimap that:
- Shows terrain/slot types, mining locations, placed buildings, starting zones — colour-coded.
- Displays a rectangle for the current viewport (updates as the player pans the main grid).
- Click/drag on minimap re-centres the main grid.
- Is reusable inside the zone-select dialog (with starting-zone highlight mode).

---

## 2. Architecture

```mermaid
graph TD
  GRID[MercuryGridComponent\nexpose viewportRect signal] -->|readonly signal| MINIMAP
  GS[GameStateService\nmercuryBuildings] --> MINIMAP
  DS[DataService\nmercuryMapData] --> MINIMAP
  MINIMAP[MercuryMinimapComponent\ncanvas, throttled redraw] -->|centreViewport output| GRID
  ZONE[MercuryZoneSelectComponent] -->|embed minimap| MINIMAP
  MINIMAP -->|highlight input| ZONE
```

### Key design decisions

- **`MercuryMinimapComponent`** lives at `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts`. Single component, reused in both HUD and zone-select.
- **Viewport rect** is exposed from `MercuryGridComponent` as a `readonly viewportRect: Signal<{ col: number; row: number; cols: number; rows: number }>` — computed from `panX`, `panY`, `viewW`, `viewH` and the isometric geometry. The minimap subscribes via `input()`.
- **Click-to-jump**: the minimap emits `centreOnTile = output<{ col: number; row: number }>()`. `MercuryGridComponent` accepts a new `readonly jumpTo = input<{ col: number; row: number } | null>(null)` and on change applies the corresponding pan offset.
- **Rendering strategy**: a canvas of ~200×120 px. Scale factor: `scaleX = 200 / 128`, `scaleY = 120 / 128`. Redraw is **throttled** — only when `mercuryBuildings()` changes or viewport changes (use an `effect()` in the component with `untracked()` to call `scheduleRedraw()`). Not every RAF frame.
- **Zone-select mode**: a boolean `input<boolean>(false) readonly highlightZones`. When true, draw coloured overlays for `startingZones` from `mercury-map.json` and don't show the viewport rect.
- **No RAF loop** for the minimap itself — use `requestAnimationFrame` only if a redraw is pending (dirty flag pattern: `private _dirty = false; private _rafId = 0;`). Cancel RAF on destroy.

---

## 3. Files changed

### `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` (new)
```ts
@Component({
  selector: 'app-mercury-minimap',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './minimap.component.html',
  styleUrl: './minimap.component.scss',
})
export class MercuryMinimapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('minimapCanvas') private canvasRef!: ElementRef<HTMLCanvasElement>;
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly destroyRef = inject(DestroyRef);

  readonly viewportRect = input<{ col: number; row: number; cols: number; rows: number } | null>(null);
  readonly highlightZones = input<boolean>(false);
  readonly centreOnTile = output<{ col: number; row: number }>();

  // dirty-flag RAF pattern
  private _dirty = false;
  private _rafId = 0;
  private ctx!: CanvasRenderingContext2D;
  private readonly onClickBound = this.onClick.bind(this);

  constructor() {
    effect(() => {
      // react to buildings or viewport changes
      this.gameState.mercuryBuildings();
      this.viewportRect();
      untracked(() => this.scheduleRedraw());
    });
  }

  ngAfterViewInit(): void { /* setup ctx, add click listener, scheduleRedraw */ }
  ngOnDestroy(): void { /* cancelAnimationFrame, remove listeners */ }

  private scheduleRedraw(): void { /* set _dirty, if !_rafId request frame */ }
  private draw(): void { /* render terrain, slots, buildings, viewport rect or zone overlays */ }
  private onClick(e: MouseEvent): void { /* map click → tile col/row → emit centreOnTile */ }
}
```

### `src/app/features/mercury/mercury-hud/minimap/minimap.component.html` (new)
- `<canvas #minimapCanvas>` with fixed width/height set in SCSS.

### `src/app/features/mercury/mercury-hud/minimap/minimap.component.scss` (new)
- Fixed size, border from tokens, `cursor: crosshair`.

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- Add `readonly viewportRect = computed(() => this.computeViewportRect())` as a public readonly signal.
  - `computeViewportRect()`: using `panX`, `panY`, `viewW`, `viewH` and isometric math, compute which grid cols/rows are visible. Return `{ col, row, cols, rows }`.
- Add `readonly jumpTo = input<{ col: number; row: number } | null>(null)`.
  - In `ngAfterViewInit` / `effect()`: when `jumpTo()` changes to non-null, compute the pan offset that centres on that tile and call `clampPan()`.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` (edit)
- Replace placeholder minimap div with `<app-mercury-minimap [viewportRect]="..." (centreOnTile)="...">`.

### `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.html` (edit)
- Embed `<app-mercury-minimap [highlightZones]="true">` for spatial zone preview.

### `src/app/features/mercury/mercury.component.ts` (edit)
- Wire `jumpTo` input on the grid from the minimap's `centreOnTile` output via a local signal.

---

## 4. Terrain colour map for minimap rendering

| Terrain / slot type | Colour |
|---|---|
| `polar` | `#5a7a9a` |
| `flat` | `#c4a46b` |
| `crater_rim` | `#9a8870` |
| `crater` | `#2a3550` |
| `mining_location` overlay | `#ffcc44` (dot) |
| `refinery` overlay | `#88bbff` |
| Placed building | `#ffffff` (small rect) |
| Viewport rect | `rgba(255,255,255,0.5)` outline |
| Starting zone highlight | zone-specific hue from tokens or fixed palette |

Terrain for each tile is derived from `mercury-map.json` `terrainRules` (row-band rules) + `craterOverrides` — same logic as the main grid. No new JSON fields needed.

---

## 5. Gaps & decisions

| Gap | Decision |
|---|---|
| 128×128 map × 2 colours = 16 384 rects — is that cheap enough? | Draw as `fillRect(x*sx, y*sy, sx, sy)` in a single loop. At scale 200/128 ≈ 1.56 px/tile this is ~16k tiny fillRect calls per redraw. Acceptable since redraws are throttled (not every frame). If profiling shows it's slow, render terrain to an offscreen canvas once and blit. |
| `viewportRect` computation from pan/zoom | Use the inverse of `toScreen()`: find the grid tile at each canvas corner. Clamp to [0, 127]. |
| Zone-select doesn't know viewport | When `highlightZones = true`, omit the viewport rect entirely; the minimap is read-only there. |

---

## 6. Assets

None — the minimap uses programmatic canvas rendering.
