# Plan: 29-1 — Europa Impact: Missing Visual & Mechanical Effects

**Block**: 29-1 | **Agent**: developer
**Depends on**: 27-1 (europa priority event exists), 22-1 (TerraformingService)
**Priority**: CRITICAL — choosing Europa impact does nothing visually or mechanically

---

## What is broken

`checkCrossPlanetFlows()` in `TerraformingService` calls `setEuropaImpacted()` and queues a
culture event when `impactYear` is reached. However:

1. **Temperature does not change on impact** — no immediate or gradual temperature increase
   is applied to Venus's `PlanetState`.
2. **Solar day does not change** — the GDD specifies the Europa impact gives Venus a prograde
   spin of 2–8 Earth days (RNG). The orrery must flip direction from retrograde to prograde and
   spin faster. Currently nothing changes.
3. **Water coverage does not change** — Europa's ice delivers ~35–50% ocean coverage to Venus.
   Nothing updates `PlanetState.visualParams.waterOpacity` or `waterGrowthRadius`.
4. **Orrery spin stays retrograde** — `axisRotationDirection` and `axisSpinSpeed` on Venus are
   never updated to reflect the new prograde spin.
5. **Wind speed / atmosphere** — atmosphere pressure increases from the volatiles delivered
   (ice water vapour + impact ejecta); wind speed may increase. These should also update.

### Root cause
`checkCrossPlanetFlows()` marks `impacted = true` and adds a culture event — but never writes
any new values to Venus's `PlanetState` or its visual params. The physical condition targets
for the `europa_impact` path exist in `terraforming.json` (under `visualTargets.europa_impact`)
but `computeVisualParams()` blends them. The immediate step-change on impact day is simply
never triggered.

---

## Files to change

| File | What changes |
|---|---|
| `src/app/core/services/game-state.service.ts` | New `applyEuropaImpactToVenus(solarDayRng)` mutation |
| `src/app/core/systems/terraforming.service.ts` | Call `applyEuropaImpactToVenus()` on impact year; RNG solar day; update orrery params |
| `src/app/core/models/game-state.model.ts` | Add `solarDayEarthDays?: number` to `PlanetState` (or ensure `PhysicalConditionTargets` drives it) |
| `public/data/planets.json` | Ensure Venus `axisRotationDirection` and `axisSpinSpeed` initial values are correct |

---

## Change 1 — RNG solar day on commit

The solar day (2–8 Earth days, prograde) is decided when `commitVenusOpeningDecision('europa_impact')` is called, not when the impact arrives. Store the RNG value so it survives to impact time.

**File**: `src/app/core/models/game-state.model.ts`

Find `EuropaState` and add one field:
```ts
export interface EuropaState {
  missionAuthorised: boolean;
  impactYear: number;
  impacted: boolean;
  lifeConfirmed: boolean;
  /** Resulting Venus solar day in Earth days, decided at commitment (2–8, RNG). */
  venusSolarDayResult: number;
}
```

**File**: `src/app/core/systems/terraforming.service.ts`

In `commitVenusOpeningDecision('europa_impact')`, right after `this.gameState.authoriseEuropa(arrivalYear)`:
```ts
// Roll RNG solar day: prograde 2–8 Earth days
const venusSolarDay = 2 + Math.random() * 6; // [2.0, 8.0)
this.gameState.setEuropaSolarDayResult(venusSolarDay);
```

**File**: `src/app/core/services/game-state.service.ts`

Add mutation method:
```ts
setEuropaSolarDayResult(solarDay: number): void {
  this._europaState.update((e) => ({ ...e, venusSolarDayResult: solarDay }));
}
```

Ensure `venusSolarDayResult` is included in `serialize()` and `hydrate()`. Initial value: `0`.

---

## Change 2 — Apply impact effects when year >= impactYear

**File**: `src/app/core/systems/terraforming.service.ts`

Find `checkCrossPlanetFlows(year)`. After `this.gameState.setEuropaImpacted()`, add:

```ts
// Apply all physical effects of the Europa impact on Venus
const europa = this.gameState.europaState();
this._applyEuropaImpactEffects(europa.venusSolarDayResult);
```

Add the new private method:
```ts
/**
 * Applies the immediate physical changes to Venus when Europa impacts.
 * Temperature, solar day, water coverage, orrery spin — all step-change here.
 * Gradual effects (atmosphere, temperature bleed) are handled by
 * computeVisualParams() blending toward the europa_impact visual targets.
 */
private _applyEuropaImpactEffects(solarDayEarthDays: number): void {
  // 1. Temperature: initial spike (plume heat), then Phase 1 begins its new
  //    extended duration. The spike is +60°C above the pre-impact Venus baseline.
  const currentVenus = this.gameState.planets()['venus'];
  if (!currentVenus) return;
  const impactTempSpike = currentVenus.temperatureCelsius + 60;
  this.gameState.setPlanetTemperature('venus', impactTempSpike);

  // 2. Solar day and orrery spin direction (prograde = positive spin direction).
  //    Store solarDayEarthDays in Venus's PlanetState for the overview panel.
  this.gameState.setVenusSolarDay(solarDayEarthDays);

  // 3. Orrery visual: flip to prograde, increase spin speed to reflect short day.
  //    axisSpinSpeed is relative (0.5 = fast), so use 0.8 for 2-day solar day,
  //    scale down toward 0.4 for 8-day.
  const spinSpeed = 0.8 - ((solarDayEarthDays - 2) / 6) * 0.4; // 0.8 at 2d, 0.4 at 8d
  this.gameState.updatePlanetVisualParams('venus', {
    axisSpinSpeed: spinSpeed,
    axisRotationDirection: 'prograde',
  });

  // 4. Water coverage: Europa's ice delivers water immediately (coverage arrives
  //    over the impact plume period, modelled as a direct visual param update).
  //    GDD: ~35–50% ocean coverage — use the midpoint (42%) as the step-change.
  //    The actual gradual growth is handled by the terra visual targets.
  this.gameState.updatePlanetVisualParams('venus', {
    waterOpacity: 0.42,
    waterGrowthRadius: 0.35,
  });

  // 5. Atmosphere pressure: impact adds volatiles — jump the pressure up.
  //    Venus pre-impact: ~90 atm. Post-plume: add ~5 atm from impact ejecta.
  this.gameState.setPlanetAtmosphere('venus', currentVenus.atmospherePressure + 5);
}
```

---

## Change 3 — GameStateService mutations needed

**File**: `src/app/core/services/game-state.service.ts`

Add the following mutation methods (follow the existing pattern for `updatePlanetVisualParams`):

```ts
/** Sets Venus post-Europa solar day length. Stored for the planetary data panel. */
setVenusSolarDay(earthDays: number): void {
  this._planets.update((planets) => {
    const venus = planets['venus'];
    if (!venus) return planets;
    return { ...planets, venus: { ...venus, solarDayEarthDays: earthDays } };
  });
}

/** Sets a planet's surface temperature directly. */
setPlanetTemperature(planetId: string, celsius: number): void {
  this._planets.update((planets) => {
    const p = planets[planetId];
    if (!p) return planets;
    return { ...planets, [planetId]: { ...p, temperatureCelsius: celsius } };
  });
}

/** Sets a planet's atmosphere pressure directly. */
setPlanetAtmosphere(planetId: string, atm: number): void {
  this._planets.update((planets) => {
    const p = planets[planetId];
    if (!p) return planets;
    return { ...planets, [planetId]: { ...p, atmospherePressure: atm } };
  });
}
```

Note: `solarDayEarthDays` must be added to `PlanetState` in `planet.model.ts`:
```ts
export interface PlanetState {
  // ... existing fields ...
  /** Venus only: solar day length in Earth days after Europa impact. 0 = not yet set. */
  solarDayEarthDays?: number;
}
```

---

## Change 4 — Wind speed placeholder

The GDD does not specify exact wind speed values. For now, add it to the PhysicalConditionTargets
(it already has a `solarDayEarthDays` field there — this is for the gradual transition targets).
The `_applyEuropaImpactEffects` method does not need to set wind speed as a hard value; it will
be displayed in the planetary data panel as "N/A" until a proper model is added.

No code change required for wind speed in this plan.

---

## Verification checklist

1. Commit `europa_impact` Venus opening decision. **Expected**: `europaState.venusSolarDayResult` is set to a number in [2.0, 8.0). Verify with: `ng serve` + browser console.
2. Advance game years to `europa.impactYear`. **Expected**: Venus temperature immediately jumps. `ce_venus_europa_impact` culture event fires.
3. Open Venus in orrery. **Expected**: orrery planet now spins prograde (counterclockwise when viewed from above ecliptic).
4. Open Venus planet panel → Planetary Data. **Expected**: "Solar Day" shows the RNG value (2–8 days). "Water Coverage" shows ~42%.
5. Save and reload. **Expected**: `venusSolarDayResult` survives the save/load cycle.
6. `ng build` — zero TypeScript errors.
