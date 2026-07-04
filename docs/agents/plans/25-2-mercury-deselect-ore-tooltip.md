# Technical Implementation Plan: Block 25-2 — Mercury Deselect & Ore Tooltip

**Prompt block**: 25-2  
**Date**: 2026-07-04  
**Scope**: Escape/right-click cancels selection; ore% moved from persistent bar to hover tooltip.  
**Depends on**: Block 25-1 (placement state signal in MercuryBuildService).  
**Depended on by**: Nothing in Block 25 specifically, but deselect logic is foundational UX.

---

## 1. Goal

Two UX fixes:
1. **No cancel gesture** — Escape and right-click do nothing in placement/selection mode.
2. **Ore bar clutter** — ore ratios shown as a persistent bar in `BuildingInfoComponent`; should be a hover tooltip on mining-location tiles/miners.

---

## 2. Architecture

```mermaid
graph TD
  GRID[MercuryGridComponent\nkeydown + contextmenu listeners] --> MBS
  MBS[MercuryBuildService\nplacementMode signal + clearSelection()] --> GS[GameStateService]
  GRID -->|hoveredMiningLocation signal| TOOLTIP[MercuryOreTooltipComponent\nnew, thin]
  BIC[BuildingInfoComponent] -->|remove ore bar| BIC
```

### Key design decisions

- **Placement/selection state lives in `MercuryBuildService`** (already the right owner). Add a `readonly activePlacementBuildingId: Signal<string | null>` (writable internally as `_activePlacementBuildingId`). The grid's `selectedBuildingId` input becomes driven by this signal, not passed from parent. `clearSelection()` sets it to `null`. Alternatively keep `selectedBuildingId` as an `input()` and the parent clears it via a `clearSelection` output — either is clean; prefer the output approach to respect the current input boundary.
- **Escape**: add `keydown` listener on the canvas (already present — `onKeyDownBound`). Handle `key === 'Escape'` → emit `deselect` output → parent clears selection. Remove on destroy (already done).
- **Right-click**: add `contextmenu` listener on the canvas. `event.preventDefault()` (suppress browser context menu), then emit `deselect` output. Remove on destroy.
- **Ore tooltip**: a new thin `MercuryOreTooltipComponent` positioned absolutely near the cursor. It receives the `MercuryMiningLocation | null` as an `input()` and the mouse position as `{ x, y }` input. It is rendered conditionally in `mercury-grid.component.html` (or in `mercury.component.html` at root level so it can overflow the canvas boundary).
- **Remove ore bar from `BuildingInfoComponent`**: delete the persistent ore-ratio display section from `building-info.component.html` and `building-info.component.ts`. The `miningInfo` computed may stay (used by the tooltip too, or just by the building info panel for adjacency context).

---

## 3. Files changed

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- Add `readonly deselect = output<void>()`.
- In `ngAfterViewInit`: add `canvas.addEventListener('contextmenu', this.onContextMenuBound)`.
- In `ngOnDestroy`: remove `contextmenu` listener.
- Add `private readonly onContextMenuBound = this.onContextMenu.bind(this)`.
- `onContextMenu(e: MouseEvent)`: `e.preventDefault(); this.deselect.emit()`.
- `onKeyDown(e: KeyboardEvent)`: extend existing handler — `if (e.key === 'Escape') { this.deselect.emit(); }`.
- Expose `readonly hoveredMiningLocation = this._hoveredMiningLocation.asReadonly()` (signal already present per codebase search — verify it exists, otherwise add it as `signal<MercuryMiningLocation | null>(null)` updated in `updateHoverFromScreenPos`).
- Add `readonly mousePos = signal<{ x: number; y: number } | null>(null)` updated in `onMouseMove`.

### `src/app/features/mercury/mercury.component.ts` (edit)
- Handle `(deselect)` output from grid: sets `selectedBuildingId` to null (clears both grid input and sidebar selection).

### `src/app/features/mercury/mercury-hud/building-info/building-info.component.html` (edit)
- Remove the persistent ore-ratio bar block (the `miningInfo()` display section).

### `src/app/features/mercury/mercury-hud/building-info/building-info.component.ts` (edit, minimal)
- Remove `miningInfo` computed if it was only used for the bar and is no longer needed here. Keep `assignedMiners` and `minerPoolCount`.

### `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.ts` (new)
```ts
@Component({
  selector: 'app-mercury-ore-tooltip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ore-tooltip.component.html',
  styleUrl: './ore-tooltip.component.scss',
})
export class MercuryOreTooltipComponent {
  readonly miningLocation = input<MercuryMiningLocation | null>(null);
  readonly mousePos = input<{ x: number; y: number } | null>(null);
  readonly visible = computed(() => !!this.miningLocation() && !!this.mousePos());
  readonly style = computed(() => {
    const pos = this.mousePos();
    return pos ? { '--tip-x': `${pos.x + 14}px`, '--tip-y': `${pos.y - 8}px` } : {};
  });
}
```

### `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.html` (new)
- `@if (visible())`: show `miningLocation().oreRatioDisplay` in a small card. Use `[style]="style()"` to position absolutely.

### `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.scss` (new)
- Position: `absolute`, driven by `--tip-x`/`--tip-y` CSS custom props. `pointer-events: none`. Tokens-only colours (background, border, text).

### `src/app/features/mercury/mercury.component.html` (edit)
- Add `<app-mercury-ore-tooltip>` wired to grid's `hoveredMiningLocation` and `mousePos` outputs/signals.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| Right-click should not open context menu anywhere on canvas | `preventDefault()` in `contextmenu` handler is sufficient |
| Tooltip overflow outside canvas | Render tooltip in `mercury.component.html` (parent), not inside the canvas element, so it can overflow freely |
| `hoveredMiningLocation` signal already exists in grid | Verify in source; if missing, add `_hoveredMiningLocation = signal<MercuryMiningLocation | null>(null)` updated when hover enters a `mining_location` slot tile |

---

## 5. Assets

None.
