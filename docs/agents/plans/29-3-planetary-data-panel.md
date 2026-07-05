# Plan: 29-3 — Planetary Data Panel: Remove Tabs, Add Fields

**Block**: 29-3 | **Agent**: developer + ui-ux-specialist
**Depends on**: 29-1 (solarDayEarthDays field on PlanetState)
**Priority**: HIGH — Earth still shows tabs; planetary data is incomplete for all planets

---

## What is broken

### Problem A — Earth has tabs that should not exist

Current `planet-panel.component.html` has:
- Earth → `@else if (isEarth())` branch renders Research / Bio Phases / Overview / Terraforming tabs
- Non-Earth → `@else` renders `<app-planet-overview>` + `<app-terraforming-panel>` inline

The finding: **remove all tabs from all planets**. Always show "Planetary Data" as a section
title instead. Earth should show its overview inline (no tabs needed). If a planet has
terraforming data (Mars, Venus), show that below the planetary data.

### Problem B — Missing data fields in the overview

`overview.component.html` shows only: Atmosphere, Temperature, Population.
Missing fields requested: Water Coverage, Oxygen (%), Wind Speed, Solar Day.

The model has `solarDayEarthDays?: number` on `PlanetState` (added in 29-1).
Water coverage is needed but not yet in `PlanetState`. Oxygen % and wind speed are not in the model.

### Problem C — Planetary data not updating reactively

All fields must update reactively whenever game state changes. They derive from `PlanetState`
signals, so they already will as long as they are `computed()` values — no extra work needed
beyond adding the fields.

---

## Files to change

| File | What changes |
|---|---|
| `src/app/features/planet-panel/planet-panel.component.ts` | Remove tab logic; simplify to always-inline layout |
| `src/app/features/planet-panel/planet-panel.component.html` | Remove all `<nav>` tab markup; unified layout |
| `src/app/features/planet-panel/overview/overview.component.html` | Add missing data fields under "Planetary Data" title |
| `src/app/core/models/planet.model.ts` | Add `waterCoveragePercent?: number` to `PlanetState` |
| `src/app/core/services/game-state.service.ts` | Add `setVenusWaterCoverage()` mutation (used by 29-1) |
| `public/data/planets.json` | Add initial `waterCoveragePercent` values for each planet |

---

## Change 1 — Remove all tabs from PlanetPanelComponent

**File**: `src/app/features/planet-panel/planet-panel.component.ts`

Remove the `activeTab` signal, `setTab()` method, and `activeTabId()` computed.
Remove the `PlanetPanelTab` type export.
Remove the imports for `ResearchComponent` and `BioPhaseComponent` (they are no longer shown in the panel — Earth research is accessed via the Research Hub button).

Remove these computed signals (they're no longer needed):
```ts
readonly isConditionsOnly = ...   // remove
readonly isInlinePlanet = ...     // remove (was added in 26-2)
```

Simplify the imports array to keep only:
```ts
imports: [PlanetOverviewComponent, TerraformingPanelComponent],
```

**File**: `src/app/features/planet-panel/planet-panel.component.html`

Replace the entire `@else if (isEarth()) { ... } @else { ... }` section with a single layout:

**Before (Earth branch):**
```html
  } @else if (isEarth()) {
    <nav class="planet-panel__tabs" ...>
      ...4 tab buttons...
    </nav>
    <div class="planet-panel__content" ...>
      @switch (activeTab()) { ... }
    </div>
  } @else {
    <div class="planet-panel__content planet-panel__content--inline">
      <app-planet-overview [planetId]="id" />
      <app-terraforming-panel [planetId]="id" />
    </div>
  }
```

**After (unified layout for all planets):**
```html
  } @else {
    <div class="planet-panel__content planet-panel__content--inline">
      <app-planet-overview [planetId]="id" />
      @if (hasTerraforming()) {
        <app-terraforming-panel [planetId]="id" />
      }
    </div>
  }
```

Where `hasTerraforming` is a new computed:
```ts
readonly hasTerraforming = computed(() =>
  ['mars', 'venus'].includes(this.planetId() ?? ''),
);
```

---

## Change 2 — Add "Planetary Data" title and new fields to overview

**File**: `src/app/features/planet-panel/overview/overview.component.ts`

Add `waterCoveragePercent` and `solarDayEarthDays` to the computed:
```ts
readonly planet = computed(() => this.gameState.planets()[this.planetId()] ?? null);

// Already available from PlanetState. Use optional chaining; show '—' when absent.
```

No extra computed needed — values come directly from `PlanetState`.

**File**: `src/app/features/planet-panel/overview/overview.component.html`

Replace the current `<dl>` with a titled section:

**Before:**
```html
@if (planet(); as p) {
  <dl class="planet-overview">
    <div class="planet-overview__stat">
      <dt>Atmosphere</dt>
      <dd>{{ p.atmospherePressure | number:'1.2-2' }} <span ...>atm</span></dd>
    </div>
    <div class="planet-overview__stat">
      <dt>Temperature</dt>
      <dd>{{ p.temperatureCelsius | number:'1.0-0' }} <span ...>°C</span></dd>
    </div>
    <div class="planet-overview__stat">
      <dt>Population</dt>
      <dd>{{ p.population | number }}</dd>
    </div>
  </dl>
} @else {
  <p class="planet-overview__empty">No data available.</p>
}
```

**After:**
```html
@if (planet(); as p) {
  <section class="planet-overview">
    <h3 class="planet-overview__title">Planetary Data</h3>
    <dl class="planet-overview__stats">
      <div class="planet-overview__stat">
        <dt>Atmosphere</dt>
        <dd>{{ p.atmospherePressure | number:'1.2-2' }} <span class="planet-overview__unit">atm</span></dd>
      </div>
      <div class="planet-overview__stat">
        <dt>Temperature</dt>
        <dd>{{ p.temperatureCelsius | number:'1.0-0' }} <span class="planet-overview__unit">°C</span></dd>
      </div>
      @if (p.waterCoveragePercent !== undefined && p.waterCoveragePercent > 0) {
        <div class="planet-overview__stat">
          <dt>Water Coverage</dt>
          <dd>{{ p.waterCoveragePercent | number:'1.0-1' }}<span class="planet-overview__unit">%</span></dd>
        </div>
      }
      @if (p.solarDayEarthDays !== undefined && p.solarDayEarthDays > 0) {
        <div class="planet-overview__stat">
          <dt>Solar Day</dt>
          <dd>{{ p.solarDayEarthDays | number:'1.1-1' }} <span class="planet-overview__unit">Earth days</span></dd>
        </div>
      }
      <div class="planet-overview__stat">
        <dt>Oxygen</dt>
        <dd>{{ (p.oxygenPercent ?? 0) | number:'1.1-1' }}<span class="planet-overview__unit">%</span></dd>
      </div>
      <div class="planet-overview__stat">
        <dt>Wind Speed</dt>
        <dd>{{ p.windSpeedKmh !== undefined ? ((p.windSpeedKmh | number:'1.0-0') + ' km/h') : '—' }}</dd>
      </div>
      <div class="planet-overview__stat">
        <dt>Population</dt>
        <dd>{{ p.population | number }}</dd>
      </div>
    </dl>
  </section>
} @else {
  <p class="planet-overview__empty">No data available.</p>
}
```

---

## Change 3 — Add new fields to PlanetState

**File**: `src/app/core/models/planet.model.ts`

Find `PlanetState` interface and add after `population`:
```ts
  /** Water coverage as a percentage [0–100]. 0 = none; derived from terraforming. */
  waterCoveragePercent?: number;
  /** Atmospheric O₂ percentage [0–100]. */
  oxygenPercent?: number;
  /** Surface wind speed in km/h. Based on atmospheric density + spin rate. */
  windSpeedKmh?: number;
  /** Solar day length in Earth days. Venus: set by Europa impact RNG; others: static. */
  solarDayEarthDays?: number;
```

---

## Change 4 — Initial values in planets.json

**File**: `public/data/planets.json`

For each planet, add the initial values (these match real-world data where applicable):
- **Earth**: `waterCoveragePercent: 71, oxygenPercent: 21, windSpeedKmh: 20, solarDayEarthDays: 1`
- **Mars**: `waterCoveragePercent: 0, oxygenPercent: 0.13, windSpeedKmh: 50, solarDayEarthDays: 1.03`
- **Venus**: `waterCoveragePercent: 0, oxygenPercent: 0, windSpeedKmh: 360, solarDayEarthDays: 243`
  (Venus retrograde 243-day solar day before Europa impact)
- **Moon**: `waterCoveragePercent: 0, oxygenPercent: 0, windSpeedKmh: 0, solarDayEarthDays: 29.5`

These initial values must also be set in `GameStateService`'s `INITIAL_PLANETS` constant
(or wherever planet state is initialised from JSON).

---

## Verification checklist

1. Open any planet panel (Earth, Mars, Venus). **Expected**: no tabs — single column of "Planetary Data" stats, then terraforming panel below (if Mars/Venus).
2. Earth: only shows Planetary Data with the fields listed. No Research tab, no Bio Phases tab.
3. Venus: Solar Day shows "243 Earth days" pre-impact. After Europa impact (from 29-1), shows RNG value (2–8 days).
4. Mars: shows correct real-world initial values.
5. `ng build` — zero TypeScript errors. No unused `PlanetPanelTab` type.
