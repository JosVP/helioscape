# Plan: 26-4 — Dyson Shade & Asteroid Water Mechanics Redesign

**Block**: 26-4 | **Agent**: developer
**Depends on**: 26-1 (phase-gated progression), 26-2 (panel UI), 22-1 (TerraformingService state)
**Priority**: HIGH — core interaction mechanics redesigned from playtest feedback

---

## Before you start

Read `public/data/terraforming.json` — find the Venus cooling phase (Dyson Shade) and the Mars/Venus
water delivery phase (asteroid redirection).
Read `src/app/core/systems/terraforming.service.ts` — find existing `dysonShadeAllocation` and
`asteroidExtractionRate` handling.
Read `docs/GDD/terraforming-options.md` — authoritative description of both mechanics.
Read `docs/GDD/main-gdd.md` — Europa retrograde Venus spin-up spec (single Europa impact, 2–8 day
solar day prograde, replaces all prior two-moon paths).

---

## Problem statement (from playtest)

1. **These controls are always visible** — they must only appear after the player has chosen the
   phase option that enables them (Dyson Shade for Venus cooling; Asteroid Redirection for water delivery).
2. **Range sliders** — replace with discrete `+5 / +10 / +20` buttons. Each click:
   a. Withdraws the required resources immediately.
   b. Starts a multi-year travel/effect delay.
   c. Shows an in-transit indicator until the effect lands.
3. **No phase end on slider** — the phase ends automatically when the target threshold is reached.
   The control is hidden once the threshold is met.
4. **Asteroid over-delivery cap** — player cannot queue more asteroid redirections than needed to
   reach target. A planet must never reach 100% water. Enforce a cap: if queuing the next +X would
   exceed the target, only allow up to the target.
5. **Venus spin-up revised** (GDD update): single Europa impact, prograde path, result is a 2–8 day
   solar day. Drop all references to Callisto, two-moon paths. Update `public/data/terraforming.json`
   and any enum in `src/app/core/models/` accordingly.

---

## Architecture & Strategy

### Dyson Shade Allocation (Venus cooling)

State in `GameStateService.terraforming['venus']`:
```ts
dysonShadeAllocation: number;        // % panels redirected to shade (0–100)
dysonShadeInTransit: DysonShadeOrder[]; // queued batches, each with arrivalYear + panelCount
```

`DysonShadeOrder`: `{ orderedYear: number; panelCount: number; arrivalYear: number }`

Travel time: read from `terraforming.json` → `dysonShadeTransitYears` (default: suggest 5 years to
travel from Mercury to Venus; confirm with GDD).

On `+5 / +10 / +20` click:
1. Check cost (`panelCount * costPerPanel`) in `ResourcesService`. Deduct immediately.
2. Push a `DysonShadeOrder` to `dysonShadeInTransit` with `arrivalYear = gameYear + transitYears`.
3. Each tick: for orders where `arrivalYear <= gameYear`, apply the panels to `dysonShadeAllocation`
   and remove the order.
4. When `dysonShadeAllocation >= coolingTarget` (from JSON): mark this phase option complete,
   hide the control, advance phase.

### Asteroid Water Delivery (Mars/Venus water)

State in `GameStateService.terraforming[planetId]`:
```ts
asteroidDeliveries: AsteroidDelivery[];   // queued deliveries
waterLevel: number;                        // 0–max (never 100%)
```

`AsteroidDelivery`: `{ orderedYear: number; waterVolume: number; mineralCost: number; arrivalYear: number }`

Cap: `waterLevel + sum(pending deliveries water) < waterCap` (from JSON, e.g. 90% max).

On `+5 / +10 / +20` click:
1. Calculate actual deliverable volume (capped so total doesn't exceed `waterCap`).
2. Check mineral cost. Deduct immediately.
3. Push `AsteroidDelivery`. If at cap: grey out all buttons with tooltip "Target reached — awaiting delivery".
4. Each tick: apply arrived deliveries.
5. When `waterLevel >= waterTarget`: phase complete, hide control.

### Component: `TerraformingBoostActionComponent`

Replaces the existing slider in `TerraformingBoostPanelComponent`. Used for BOTH Dyson Shade and
Asteroid Water (pass `boostType: 'dyson_shade' | 'asteroid_water'` as input).

Template:
```html
<div class="boost-action">
  <h4>{{ title() }}</h4>
  <p class="boost-action__transit">In transit: {{ inTransitAmount() }} panels/km³</p>
  <div class="boost-action__buttons">
    @for (step of steps(); track step) {
      <button (click)="order(step)" [disabled]="!canAfford(step) || atCap()">+{{ step }}</button>
    }
  </div>
  <p class="boost-action__cost">{{ costLabel() }}</p>
</div>
```

Steps `[5, 10, 20]` from JSON config.

### Venus spin-up: data & enum update

- `public/data/terraforming.json`: Venus spin-up phase — remove `callisto_europa_retrograde` option.
  Keep `wild_venus` and `europa_retrograde` (single Europa impact, prograde). Update descriptions.
- `src/app/core/models/game-state.model.ts` `venusSpinPath`: remove `'callisto_europa_retrograde'`.
  Valid values: `'none' | 'wild_venus' | 'europa_retrograde'`.

---

## Files to create

| File | Purpose |
|---|---|
| `src/app/features/planet-panel/terraforming/terraforming-boost-action/terraforming-boost-action.component.ts` + `.html` + `.scss` | +5/+10/+20 button group with transit indicator |

## Files to modify

| File | Change |
|---|---|
| `src/app/core/services/game-state.service.ts` | Add `dysonShadeInTransit`, `asteroidDeliveries`, `waterLevel` per planet to terraforming state |
| `src/app/core/systems/terraforming.service.ts` | Add tick processing for in-transit orders; phase-completion checks; cap enforcement |
| `src/app/core/models/game-state.model.ts` | Add `DysonShadeOrder`, `AsteroidDelivery` types; update `venusSpinPath` enum |
| `src/app/features/planet-panel/terraforming/terraforming-boost-panel/*.ts` + `.html` | Replace slider with `TerraformingBoostActionComponent`; guard visibility behind phase choice |
| `public/data/terraforming.json` | Add `dysonShadeTransitYears`, `asteroidTransitYears`, `dysonPanelCostPerUnit`, `asteroidMineralCostPerUnit`, `coolingTarget`, `waterTarget`, `waterCap`, `boostSteps: [5, 10, 20]`. Remove `callisto_europa_retrograde`. |

---

## Subtasks

### Milestone 1 — Data
- [ ] `terraforming.json`: add all new config fields above. Remove obsolete Venus spin path.
- [ ] `game-state.model.ts`: add `DysonShadeOrder`, `AsteroidDelivery` interfaces; update `venusSpinPath`.

### Milestone 2 — State
- [ ] `GameStateService`: extend terraforming state with `dysonShadeInTransit`, `asteroidDeliveries`, `waterLevel`. Include in save/load.

### Milestone 3 — Service logic
- [ ] `TerraformingService`: in tick handler, process transit queues. Apply arrived orders. Check thresholds. Trigger phase completion when targets met.

### Milestone 4 — Boost action component
- [ ] Create `TerraformingBoostActionComponent` with `+5/+10/+20` buttons, cost display, in-transit count, cap disable.

### Milestone 5 — Panel wiring
- [ ] `TerraformingBoostPanelComponent`: replace slider with new component. Add `@if (isOptionChosen('dyson_shade'))` / `@if (isOptionChosen('asteroid_water'))` guards.

### Milestone 6 — Verify
- [ ] Controls only visible after choosing the relevant phase option.
- [ ] Clicking `+5` deducts resources, shows in-transit indicator.
- [ ] After `transitYears`, value applies.
- [ ] Can't exceed cap; buttons disabled at cap.
- [ ] Phase ends and control hides when target reached.
- [ ] Venus spin-up shows only two options; no Callisto reference anywhere.
