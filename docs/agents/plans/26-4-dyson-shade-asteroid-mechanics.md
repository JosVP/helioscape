# Plan: 26-4 — Dyson Shade & Asteroid Water Mechanics Redesign

**Block**: 26-4 | **Agent**: developer
**Depends on**: 26-1 (phase gating done), 26-2 (panel UI done), 22-1 (TerraformingService)
**Priority**: HIGH — core interaction mechanics redesigned from playtest feedback

---

## What is broken and what to build

### Current state
`TerraformingSliderComponent` renders range sliders for Dyson Shade Allocation and Asteroid
Extraction Rate. These sliders are always shown once the Venus opening decision is made.
The `setSliderValue()` method in `TerraformingService` stores the value but nothing enforces
the "option must be chosen first" gate, no transit delay, no threshold completion.

### Target state
1. **Visibility gate**: these controls only appear once the player has committed to the
   relevant terraforming choice in that phase. Dyson Shade: gated behind the Dyson shade cooling
   choice. Asteroid Water: gated behind the asteroid redirection choice.
2. **Sliders replaced by discrete `+5 / +10 / +20` buttons** with immediate resource withdrawal
   and a transit delay before the effect lands.
3. **Threshold completion**: the phase auto-completes when the target is reached. Control hides.
4. **Venus spin-up data cleanup**: remove `callisto_europa_retrograde` — Venus has two paths only.

---

## Files to change

| File | What changes |
|---|---|
| `public/data/terraforming.json` | Add transit config; remove callisto path; add targets/caps/costs per phase option |
| `src/app/core/models/game-state.model.ts` | Add `DysonShadeOrder`, `AsteroidDelivery` interfaces; update `venusSpinPath` enum |
| `src/app/core/services/game-state.service.ts` | Add `dysonShadeInTransit`, `asteroidDeliveries`, `waterLevel` to Venus/Mars terraforming state; include in save/load |
| `src/app/core/systems/terraforming.service.ts` | Add tick processing for in-transit orders; threshold checks; new public methods |
| `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts` + `.html` | Replace slider with new action buttons; add gate checks |
| `src/app/features/planet-panel/terraforming/terraforming-slider/terraforming-slider.component.ts` | Delete or keep for non-boost sliders; see note below |

---

## Change 1 — Data (`public/data/terraforming.json`)

### 1a — Remove `callisto_europa_retrograde`
Find any Venus spin-up phase option with id `"callisto_europa_retrograde"` and delete it
from the `choices` array. Keep `"wild"` and `"europa_impact"` (which already exist from the
`venusOpeningDecision` system).

### 1b — Add config fields to the Venus cooling and Mars/Venus water phases
For the **Dyson Shade cooling phase option** (the one that enables shade allocation), add:
```json
"dysonShadeConfig": {
  "transitYears": 5,
  "costPerUnit": { "dysonPercent": 1 },
  "coolingTargetPercent": 30,
  "boostSteps": [5, 10, 20]
}
```
For the **Asteroid Water delivery phase option**, add:
```json
"asteroidWaterConfig": {
  "transitYears": 8,
  "mineralCostPerUnit": 50,
  "waterTargetKm3": 1000,
  "waterCapKm3": 2700,
  "boostSteps": [5, 10, 20]
}
```
Adjust numbers to match the GDD. The point is the service reads these from JSON, never hardcodes.

---

## Change 2 — Models (`src/app/core/models/game-state.model.ts`)

Add two new interfaces:
```ts
export interface DysonShadeOrder {
  readonly orderedYear: number;
  readonly panelCount: number;
  readonly arrivalYear: number;
}

export interface AsteroidDelivery {
  readonly orderedYear: number;
  readonly waterVolume: number;
  readonly mineralCost: number;
  readonly arrivalYear: number;
}
```

Find `venusSpinPath` type and remove `'callisto_europa_retrograde'`. It must be:
```ts
venusSpinPath: 'none' | 'wild' | 'europa_impact';
```
(Match the exact string values already used by `commitVenusOpeningDecision()`.)

---

## Change 3 — Game state (`src/app/core/services/game-state.service.ts`)

Find `PlanetTerraformingState` (or wherever the per-planet terraforming state shape is defined).
Add three new fields:
```ts
dysonShadeInTransit: DysonShadeOrder[];   // Venus only
asteroidDeliveries: AsteroidDelivery[];   // Venus and Mars
waterLevelKm3: number;                    // Venus and Mars
```

Add mutation methods (follow the existing pattern for terraforming state mutations):
```ts
queueDysonShadeOrder(order: DysonShadeOrder): void { ... }  // appends to dysonShadeInTransit
applyDysonShadeArrival(planetId: string, panelCount: number): void { ... }  // adds to dysonShadeAllocation
queueAsteroidDelivery(planetId: string, delivery: AsteroidDelivery): void { ... }
applyAsteroidArrival(planetId: string, waterVolume: number): void { ... }  // adds to waterLevelKm3
```

Ensure all four new fields are included in `serialize()` and `hydrate()`.

---

## Change 4 — TerraformingService: transit tick processing + new public API

**File**: `src/app/core/systems/terraforming.service.ts`

### 4a — In `processYear()`, after step 4 (visual params), add step 5:

```ts
// 5. Process in-transit orders for this planet
this.processInTransitOrders(planetId, year);
```

### 4b — New private method `processInTransitOrders()`:

```ts
private processInTransitOrders(planetId: string, year: number): void {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf) return;

  // Process arrived Dyson shade orders
  const arrivedShade = tf.dysonShadeInTransit.filter((o) => o.arrivalYear <= year);
  for (const order of arrivedShade) {
    this.gameState.applyDysonShadeArrival(planetId, order.panelCount);
  }
  if (arrivedShade.length > 0) {
    // Remove arrived orders
    // (implement gameState.removeDysonShadeOrders(planetId, arrivedOrders) or
    //  filter the array inline — follow existing mutation pattern)
    this.checkDysonShadeCoolingComplete(planetId);
  }

  // Process arrived asteroid deliveries
  const arrivedWater = tf.asteroidDeliveries.filter((d) => d.arrivalYear <= year);
  for (const delivery of arrivedWater) {
    this.gameState.applyAsteroidArrival(planetId, delivery.waterVolume);
  }
  if (arrivedWater.length > 0) {
    // Remove arrived deliveries
    this.checkAsteroidWaterComplete(planetId);
  }
}
```

### 4c — Add threshold-completion checks:

```ts
private checkDysonShadeCoolingComplete(planetId: string): void {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf) return;
  const config = this.getDysonShadeConfig(planetId); // reads from JSON
  if (!config) return;
  if (tf.dysonShadeAllocation >= config.coolingTargetPercent) {
    // Mark the dyson shade phase option as complete
    // — same mechanism as normal phase completion for this option
    this.advancePhase(planetId, this.gameState.gameYear());
  }
}

private checkAsteroidWaterComplete(planetId: string): void {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf) return;
  const config = this.getAsteroidWaterConfig(planetId); // reads from JSON
  if (!config) return;
  if (tf.waterLevelKm3 >= config.waterTargetKm3) {
    this.advancePhase(planetId, this.gameState.gameYear());
  }
}
```

### 4d — New public methods called by the boost panel component:

```ts
/** Orders N Dyson panels toward Venus to shade it. Deducts Dyson% immediately. */
orderDysonShadeAllocation(planetId: string, panelCount: number): void {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf) return;
  const config = this.getDysonShadeConfig(planetId);
  if (!config) return;

  const cost = config.costPerUnit.dysonPercent * panelCount;
  // Check can afford (reuse existing canAffordCost pattern)
  // Deduct cost
  // Queue order with arrivalYear = gameYear + config.transitYears
}

/** Redirects N asteroid units toward the planet. Deducts minerals immediately. */
orderAsteroidWater(planetId: string, units: number): void {
  // Similar pattern to above
  // Cap: ensure total committed water doesn't exceed config.waterCapKm3
}

/** Returns how much more water can be committed before hitting the cap. */
asteroidWaterRemainingCapacity(planetId: string): number {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf) return 0;
  const config = this.getAsteroidWaterConfig(planetId);
  if (!config) return 0;
  const committed = tf.waterLevelKm3 +
    tf.asteroidDeliveries.reduce((sum, d) => sum + d.waterVolume, 0);
  return Math.max(0, config.waterCapKm3 - committed);
}
```

---

## Change 5 — Boost panel component

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts`

Add computed signals:
```ts
readonly dysonShadeChoiceActive = computed(() => {
  const tf = this.gameState.terraforming()[this.planetId()];
  // Return true if the choice id that unlocks Dyson shade is in activeChoiceIds.
  // Read the choice id from data to avoid hardcoding.
  return tf?.activeChoiceIds.some((id) => id.includes('dyson_shade')) ?? false;
});

readonly asteroidWaterChoiceActive = computed(() => {
  const tf = this.gameState.terraforming()[this.planetId()];
  return tf?.activeChoiceIds.some((id) => id.includes('asteroid')) ?? false;
});

readonly dysonShadeInTransitCount = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.dysonShadeInTransit.length ?? 0,
);

readonly asteroidDeliveriesCount = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.asteroidDeliveries.length ?? 0,
);
```

Add action methods:
```ts
orderDysonShade(units: number): void {
  this.terraformingService.orderDysonShadeAllocation(this.planetId(), units);
}
orderAsteroidWater(units: number): void {
  this.terraformingService.orderAsteroidWater(this.planetId(), units);
}
```

**File**: `...terraforming-boost-panel.component.html`

Replace the existing slider usages for Dyson Shade and Asteroid Water with button groups.
Use `@if` guards so they only show when the relevant choice is active:

```html
@if (dysonShadeChoiceActive()) {
  <section class="boost-panel__dyson-shade">
    <h4>Dyson Shade Allocation</h4>
    <p class="boost-panel__transit">In transit: {{ dysonShadeInTransitCount() }} batches</p>
    <div class="boost-panel__steps">
      <button type="button" (click)="orderDysonShade(5)">+5</button>
      <button type="button" (click)="orderDysonShade(10)">+10</button>
      <button type="button" (click)="orderDysonShade(20)">+20</button>
    </div>
  </section>
}

@if (asteroidWaterChoiceActive()) {
  <section class="boost-panel__asteroid-water">
    <h4>Asteroid Water Delivery</h4>
    <p class="boost-panel__transit">In transit: {{ asteroidDeliveriesCount() }} deliveries</p>
    <div class="boost-panel__steps">
      <button type="button" (click)="orderAsteroidWater(5)">+5</button>
      <button type="button" (click)="orderAsteroidWater(10)">+10</button>
      <button type="button" (click)="orderAsteroidWater(20)">+20</button>
    </div>
  </section>
}
```

Remove the `<app-terraforming-slider>` for any slider that was used for these two mechanics.
The `TerraformingSliderComponent` can remain for other sliders (e.g., extraction rate) if any.

---

## Verification checklist

1. Open Venus Terraforming. Without committing the Dyson Shade cooling choice:
   **Expected**: No Dyson Shade Allocation section visible.
2. Commit the Dyson Shade choice. **Expected**: `+5 / +10 / +20` buttons appear.
3. Click `+5`. **Expected**: Dyson% resource deducted. "In transit: 1 batches" shows.
4. Advance `transitYears` in time. **Expected**: `dysonShadeAllocation` increases. Transit count decreases.
5. Reach `coolingTargetPercent`. **Expected**: Phase advances. Section disappears.
6. Check no reference to `callisto_europa_retrograde` anywhere in the codebase:
   `grep -r "callisto" src/ public/` should return zero results.
7. `ng build` — zero TypeScript errors.



