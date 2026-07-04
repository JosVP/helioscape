# Technical Implementation Plan: Block 25-7 — Default Dyson Queue Item & Conveyor Animation

**Prompt block**: 25-7  
**Date**: 2026-07-04  
**Scope**: Show the default Dyson production stream in the queue bar; add a conveyor/chevron animation on the Mercury grid canvas.  
**Depends on**: Block 9 (queue-bar component, RAF loop in grid), `DysonService` (Dyson panels rate).  
**Depended on by**: 25-5 (overdrive modifies the rate shown here).

---

## 1. Goal

Two additions:
1. **Default Dyson queue item** — Mercury always produces Dyson panels. Show this as a persistent, always-visible item at the bottom of the queue bar so the player understands the baseline activity.
2. **Conveyor animation** — a looping marching-chevron effect on production building tiles to convey flow. Cheap, derives animation phase from elapsed time, no stored mutable state.

---

## 2. Architecture

```mermaid
graph TD
  DS[DysonService\ndysonPanelsPerYear computed] --> QB[MercuryQueueBarComponent]
  GS[GameStateService\nmercuryBuildings, effectiveDysonMultiplier] --> QB
  QB -->|renders default Dyson item| TEMPLATE
  GRID[MercuryGridComponent\nRAF loop] -->|reads timestamp, draws chevrons| CANVAS
```

### Key design decisions

#### Default Dyson item

- **`MercuryQueueBarComponent`** gains a new `readonly dysonRate` computed that reads `DysonService.dysonPanelsPerYear()` (or derives it from GameStateService directly). This is the effective rate including upgrade/overdrive multipliers from 25-5.
- The "default item" is rendered as a **static template block** at the bottom of the queue list — NOT a `MercuryQueueEntry` pushed into the queue array. It is always present; it represents the continuous background stream.
- Template: shows a Dyson panel icon, "Dyson Array (continuous)" label, current rate (`X panels/yr`), and a looping progress animation (a pulsing bar or rotating indicator derived from `gameYear % 1` — use the fractional game year tick if available, otherwise just animate via CSS).
- This item is marked visually as distinct from one-off queue entries (e.g. different background, label "ongoing").

#### Conveyor animation

- Drawn in `MercuryGridComponent.drawFrame(timestamp)` — `timestamp` is already passed into `drawFrame`.
- **Phase** = `(timestamp / CONVEYOR_SPEED_MS) % 1.0` — a 0→1 looping value. `CONVEYOR_SPEED_MS` = 2000 (2 s per cycle). No stored mutable animation state; phase is purely derived from `timestamp`.
- Only drawn on **production building tiles** (`category === 'buildings'` AND building has a non-zero `effects` rate or an `energyDrawGw` > 0, indicating active consumption). Mining outpost, refinery, factory-type buildings get chevrons; solar arrays get a shimmer instead.
- **Chevron pattern**: 3–4 small `>` shapes (or `/` stripes) drawn along the bottom edge of each tile's diamond, moving in the downhill direction. Draw with `ctx.save() / restore()` around each tile clip. Opacity: 0.3–0.4 to keep it subtle.
- **Reduced motion**: check `settings.reducedMotion()` (already used in the grid). If true, skip chevron drawing.
- **Disable toggle**: a `showConveyors` constant (or future `SettingsService` flag) defaults to `true`.
- **No new RAF loop** — this is part of the existing `renderLoop` / `drawFrame` cycle.

---

## 3. Files changed

### `src/app/features/mercury/mercury-hud/queue-bar/queue-bar.component.ts` (edit)
- Inject `DysonService` (or read from `GameStateService.effectiveDysonMultiplier` + `dysonPanelsPerYear`).
- Add `readonly dysonRate = computed(...)` — effective panels per year.
- Add `readonly dysonProgress = computed(...)` — fractional progress within current year (if fractional year is tracked; otherwise omit and use CSS animation).

### `src/app/features/mercury/mercury-hud/queue-bar/queue-bar.component.html` (edit)
- Append a "default Dyson stream" block after `@for (item of queue()...)`:
```html
<div class="queue-bar__item queue-bar__item--dyson-default">
  <span class="queue-bar__item-icon">☀</span>
  <span class="queue-bar__item-label">Dyson Array</span>
  <span class="queue-bar__item-rate">{{ dysonRate() | number:'1.0-0' }} panels/yr</span>
  <span class="queue-bar__item-badge">Ongoing</span>
</div>
```

### `src/app/features/mercury/mercury-hud/queue-bar/queue-bar.component.scss` (edit)
- `.queue-bar__item--dyson-default` — slightly different background (use a token), italic label, "Ongoing" badge style.
- Pulsing progress bar on this item: `@keyframes dyson-pulse { ... }` — gentle opacity wave. No JS animation.

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- In `drawFrame(timestamp)`, after buildings are drawn: if `!reducedMotion`, draw conveyor chevrons.
- Add `private drawConveyors(timestamp: number, buildings: PlacedBuilding[]): void`:
  - Phase = `(timestamp / 2000) % 1.0`.
  - For each placed building with active production (check `building.category === 'buildings'`), compute tile screen position, draw 3–4 chevron marks offset by phase.
  - Keep draw calls minimal: `fillStyle`, `beginPath`, a few `lineTo` calls per tile. No per-frame allocation.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| What is "Dyson panels per year" now? | Read from `DysonService` — it already computes this from placed buildings' `effects`. Multiply by `effectiveDysonMultiplier` when 25-5 is done. For now use the base value. |
| Conveyor on miners too? | Miners at mining locations get a "dig" animation (subtle circular sweep) instead of a chevron. Or skip for now — miners are 25-4 scope. Mark as future polish. |
| Fractional game year for smooth Dyson progress | `GameStateService` only exposes integer `gameYear`. Fractional year tick is not currently tracked. Use CSS `animation` on the Dyson default item rather than a signal-driven bar. |

---

## 5. Assets

- **Dyson panel icon**: `public/assets/svg/icons/dyson-panel.svg` — a hexagonal wireframe shape, 24×24, obvious placeholder. Generate via `create-placeholder-svg`.
