# Technical Implementation Plan: Block 25-2 — Mercury Deselect & Ore Tooltip

## 1. Architecture & Strategy

### System context

Two UX gaps in the Mercury grid (Block 9): there is no gesture to cancel placement or clear selection, and mining-location ore percentages are a persistent bar (clutter) instead of a contextual tooltip. Sits at Block 25-2; depends on placement state established in 25-1. No later blocks depend on this directly, but deselect is foundational to every interaction going forward.

### Architecture diagram

```mermaid
graph TD
  GRID[MercuryGridComponent\nkeydown + contextmenu listeners] -->|deselect output| PARENT[mercury.component.ts]
  PARENT -->|clears selectedBuildingId| GRID
  GRID -->|hoveredMiningLocation signal| PARENT
  PARENT -->|passes to| TOOLTIP[MercuryOreTooltipComponent\nnew, thin]
  TOOLTIP -->|positioned by --tip-x/y| DOM
  BIC[BuildingInfoComponent\nremove persistent ore bar] --> BIC
```

### Key design decisions

- **Escape** is handled in the existing `onKeyDown` handler already bound to the canvas; extend it with `if (e.key === 'Escape') this.deselect.emit()`.
- **Right-click**: add a `contextmenu` listener on the canvas. `event.preventDefault()` suppresses the browser context menu; then `this.deselect.emit()`. Removed in `ngOnDestroy`.
- **`deselect` output** on `MercuryGridComponent` — the parent `mercury.component.ts` handles it by clearing `selectedBuildingId`. No placement state scattered in the component.
- **Ore tooltip** is a new thin `MercuryOreTooltipComponent` rendered in `mercury.component.html` (not inside the canvas element), so it can overflow the canvas boundary. Positioned via `--tip-x` / `--tip-y` CSS custom properties set from the mouse position signal.
- **Remove** the persistent ore-ratio display from `BuildingInfoComponent` — the `miningInfo` computed may stay if referenced elsewhere, but the template block showing it is deleted.

### Data flow

The grid exposes two readonly signals to the parent: `hoveredMiningLocation: Signal<MercuryMiningLocation | null>` and `mousePos: Signal<{ x: number; y: number } | null>`. The tooltip component receives both as `input()`. It computes `visible = !!miningLocation && !!mousePos` and `style = { '--tip-x': ..., '--tip-y': ... }`. All OnPush.

### Patterns & conventions

- Add listener in `ngAfterViewInit`; remove in `ngOnDestroy` (manual-listener rule).
- No per-event allocation in hot paths — the grid already reuses the `edgeScrollX/Y` fields for mouse position; use the same pattern for `mousePos` signal updates.
- `pointer-events: none` on the tooltip so it doesn't interfere with canvas interaction.

---

## 2. Subtasks

### Milestone 1 — Deselect gesture

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — add `readonly deselect = output<void>()`. Add `private readonly onContextMenuBound = this.onContextMenu.bind(this)`. In `ngAfterViewInit`: `canvas.addEventListener('contextmenu', this.onContextMenuBound)`. In `ngOnDestroy`: `canvas.removeEventListener('contextmenu', this.onContextMenuBound)`. Implement `onContextMenu(e: MouseEvent): void` → `e.preventDefault(); this.deselect.emit()`. Extend `onKeyDown`: add `if (e.key === 'Escape') this.deselect.emit()`.
- [ ] `src/app/features/mercury/mercury.component.ts` — bind `(deselect)` on `<app-mercury-grid>` to a handler that sets `selectedBuildingId` signal to `null` and clears the sidebar selection.

### Milestone 2 — Mouse-position & hovered-mining-location signals

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — verify `_hoveredMiningLocation = signal<MercuryMiningLocation | null>(null)` exists; if not, add it. Update it in `updateHoverFromScreenPos()` when the hovered tile has a `mining_location` slot. Add `readonly mousePos = signal<{ x: number; y: number } | null>(null)` updated in `onMouseMove` with the viewport-relative coords. Expose both `.asReadonly()`.

### Milestone 3 — Ore tooltip component

- [ ] `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.ts` — new standalone OnPush component. Inputs: `miningLocation = input<MercuryMiningLocation | null>(null)`, `mousePos = input<{ x: number; y: number } | null>(null)`. Computeds: `visible`, `style` (sets `--tip-x`, `--tip-y`). No service injection.
- [ ] `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.html` — `@if (visible())`: small card showing `miningLocation()!.oreRatioDisplay`. Bound `[style]="style()"`.
- [ ] `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.scss` — `position: absolute`, driven by `--tip-x`/`--tip-y`. `pointer-events: none`. Tokens-only colours and typography. Subtle shadow/border.
- [ ] `src/app/features/mercury/mercury.component.html` — add `<app-mercury-ore-tooltip [miningLocation]="grid.hoveredMiningLocation()" [mousePos]="grid.mousePos()">` (reference grid via `@ViewChild`).

### Milestone 4 — Remove persistent ore bar

- [ ] `src/app/features/mercury/mercury-hud/building-info/building-info.component.html` — delete the persistent ore-ratio bar / `miningInfo()` display block.
- [ ] `src/app/features/mercury/mercury-hud/building-info/building-info.component.ts` — remove `miningInfo` computed if it is no longer referenced anywhere in the template.

---

## 3. Assets

None.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- Right-click must not propagate to the browser outside the canvas. `e.preventDefault()` in the `contextmenu` handler is sufficient; also call `e.stopPropagation()` for safety.
- `mousePos` signal is updated on every `mousemove` — this is fine because the grid already handles mousemove. Write to the signal only when the value changes (compare before setting) to avoid unnecessary change-detection.
- The tooltip must hide on `mouseleave` — set `mousePos` to `null` in the existing `onMouseLeave` handler.

### Save/load

No new state. Deselect is transient UI. Safe.

### Memory & performance

Two new listeners (`contextmenu`) — cleaned up in `ngOnDestroy`, which already removes other canvas listeners.

### Accessibility & motion

Tooltip text (`oreRatioDisplay`) is plain prose — no special ARIA needed beyond the `role="tooltip"` attribute on the container.

---

## 5. Out of scope / deferred

- Full tooltip system for building info — this tooltip is mining-location-only.
- Right-click context menu with actions — **25-2** only cancels; a richer context menu is a future feature.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] Press Escape in placement mode → selection clears, no building follows cursor
- [ ] Right-click on canvas → browser context menu does NOT appear, selection clears
- [ ] Hover over a mining-location tile → ore tooltip appears near cursor with correct ratios
- [ ] Mouse leaves canvas → tooltip disappears
- [ ] Open building-info panel for a refinery near a mining location → no persistent ore bar
- [ ] Ask the user to playtest cancel/deselect and ore tooltip

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md` (Canvas components, cleanup rules)
- Prompt block: `docs/agents/prompts/25-2-mercury-deselect-ore-tooltip.txt`
- Data: `public/data/mercury-map.json` (`miningLocations.oreRatioDisplay`)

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
