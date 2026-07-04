# Technical Implementation Plan: Block 25-3 — Mercury Minimap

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
