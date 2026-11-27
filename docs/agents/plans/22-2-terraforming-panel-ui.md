# Plan: 22-2 — Terraforming Panel UI

**Block**: 22-2 | **Agent**: developer + ui-ux-specialist  
**Depends on**: 22-0 (data/interfaces), 22-1 (TerraformingService public API + GameStateService signals)  
**Parallel with**: 22-3 (phase-event dialog) — can start simultaneously after 22-1  
**Unlocks**: nothing downstream in Block 22

---

## Before you start

Read `src/app/features/planet-panel/planet-panel.component.ts` to understand the tab/section structure and how it selects the current planet.  
Read `docs/agents/ARCHITECTURE.md` § "Visual value pattern" for the progress-bar transition rules.  
Read `src/app/shared/components/progress-bar/` — reuse the existing `ProgressBarComponent`.  
Check `src/app/features/planet-panel/` for any existing `terraforming` subfolder (may be empty or absent).

---

## Files to create

All new files under `src/app/features/planet-panel/terraforming/`:

| File | Purpose |
|---|---|
| `terraforming-panel.component.ts` + `.html` + `.scss` | Container, tab integration point |
| `terraforming-phase-tracker/terraforming-phase-tracker.component.ts` + `.html` + `.scss` | Phase timeline |
| `terraforming-choice-panel/terraforming-choice-panel.component.ts` + `.html` + `.scss` | Choice selection UI |
| `terraforming-boost-panel/terraforming-boost-panel.component.ts` + `.html` + `.scss` | Boosts + always-available |
| `terraforming-slider/terraforming-slider.component.ts` + `.html` + `.scss` | Single extraction/Dyson slider |
| `terraforming-conditions/terraforming-conditions.component.ts` + `.html` + `.scss` | Physical conditions readout |

## Files to modify

| File | Change |
|---|---|
| `src/app/features/planet-panel/planet-panel.component.ts` | Add "Terraforming" tab; import new components |
| `src/app/features/planet-panel/planet-panel.component.html` | Wire tab content |

---

## Component specifications

### `TerraformingPanelComponent` (container, ~80 lines)

**Selector**: `app-terraforming-panel`  
**Inputs**: `planetId = input.required<string>()`  
**Injects**: `TerraformingService`, `GameStateService`, `DataService`

**Computed signals**:
```ts
terraformingState = computed(() => this.gameState.terraforming()[this.planetId()]);
currentPhase = computed(() => /* look up phase by currentPhaseId from data */);
isVenus = computed(() => this.planetId() === 'venus');
openingDecisionPending = computed(() =>
  this.isVenus() && this.terraformingState()?.venusOpeningDecision === null
);
```

**Template structure**:
```html
@if (openingDecisionPending()) {
  <app-venus-opening-decision [planetId]="planetId()" />
} @else {
  <app-terraforming-phase-tracker [planetId]="planetId()" />
  <app-terraforming-choice-panel [planetId]="planetId()" />
  <app-terraforming-boost-panel [planetId]="planetId()" />
  @for (slider of sliders(); track slider.id) {
    <app-terraforming-slider [slider]="slider" [planetId]="planetId()" />
  }
  <app-terraforming-conditions [planetId]="planetId()" />
}
```

---

### `TerraformingPhaseTrackerComponent`

**Purpose**: Shows the planet's full phase chain — completed phases (checkmark), current phase (with progress bar), future phases (locked/faded).

**Computed signals**:
```ts
allPhases = computed(() => /* sorted phases for this planet + pathVariant */);
currentPhaseId = computed(() => this.gameState.terraforming()[this.planetId()]?.currentPhaseId);
progress = computed(() => this.terraformingService.getPhaseProgress(this.planetId(), this.gameState.gameYear()));
```

**Progress bar**: use `<app-progress-bar [value]="progress()" [animated]="true" />`.  
The `progress` signal re-derives every game year. The 1s linear CSS transition in `ProgressBarComponent` handles the visual tick animation automatically — no additional animation code needed.

**Phase display**: each phase as a row/card:
- completed: dim, checkmark, phase name
- current: highlighted, narrator description, progress bar, phase name
- future: locked icon, phase name (no description until active)

**Venus path filtering**: only show phases that match `wild_venus` or `europa_impact` based on `venusOpeningDecision` signal. Hide the alternate-path phases.

---

### `TerraformingChoicePanelComponent`

**Purpose**: When the current phase has uncommitted choices, show choice cards. Hidden if choices are already committed.

**Computed signals**:
```ts
availableChoices = computed(() => /* current phase choices not yet in activeChoiceIds */);
hasChoices = computed(() => this.availableChoices().length > 0);
```

**Each choice card** shows:
- Name, description, tag badge (naturalist/architect)
- Cost breakdown
- Duration impact (e.g. "−15yr" or "+20yr")
- Irreversibility warning (red, with ⚠ if `isIrreversible`)
- Cross-planet effect note (e.g. "Enables Venus nitrogen export to Mars")
- "Commit" button — calls `terraformingService.applyChoice(planetId, phaseId, choiceId)`; disabled if `!canAffordChoice()`

**Multiple choices**: some phases allow multiple choices (e.g. Venus Phase 1 mirror + Dyson, which are combinable). Show all available; each has its own "Commit" button. Already-committed choices shown with a "Active ✓" badge instead of the button.

**Venus Opening Decision** is handled by a separate sub-component (see below); do not duplicate it here.

---

### `VenusOpeningDecisionComponent` (sub-component, inline in panel)

**Purpose**: The two-option spin choice shown when Venus first unlocks, before Phase 1.

**Two options side by side**: Wild Venus (left) and Europa Impact (right).

Wild Venus card:
- Day length: "~117 Earth days (unchanged)"
- Ocean: "10–50% (asteroid belt or captured moon)"
- Reversibility: "Can add orbital mirrors anytime"
- Tag: naturalist

Europa Impact card:
- Day length: "2–8 Earth days (prograde)"
- Ocean: "35–50% (delivered by impact)"
- Reversibility badge: "⚠ IRREVERSIBLE — Europa destroyed"  
- Hunt for Life warning: "Europa's ocean will remain unanalysed. The question stays open."
- Tag: architect

"Confirm" button → opens a `<app-confirm-dialog>` (existing shared component, Block 10.2) for the Europa option only, with a strong irreversibility message. Wild Venus confirms immediately.

Calls `terraformingService.commitVenusOpeningDecision(decision)`.

---

### `TerraformingBoostPanelComponent`

**Two sections** — "Boosts" (phase-specific) and "Ongoing Infrastructure" (always-available).

**Boosts section**: lists boosts for current phase not yet active.
- Each boost: name, description, cost, "−X yr" acceleration
- "Build" button → calls `terraformingService.addBoost()`; disabled if unaffordable

**Always-available section**: lists `alwaysAvailable` options where prerequisites are met.
- Prerequisites shown as e.g. "Requires: Phase 2 complete" — greyed with reason if not met
- "Build" button → calls `terraformingService.buildAlwaysAvailable()`
- Cloud settlements (Venus): show current count / max (0–5)

---

### `TerraformingSliderComponent`

**Input**: `slider = input.required<SliderParam>()`, `planetId = input.required<string>()`  
**Injects**: `TerraformingService`, `GameStateService`

**Computed**:
```ts
currentValue = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.sliderValues[this.slider().id]
  ?? this.slider().defaultValue
);
```

**Template**: HTML range input bound two-ways via `(input)` event → calls `terraformingService.setSliderValue(planetId, sliderId, value)`.  
Show the live trade-off label: e.g. for `venus_slider_dyson_shade`: "Dyson shade: 12% — Cooling speed +18%, Dyson output −12%".  
Trade-off description is computed from the slider `description` field + the current value (simple string interpolation).

**No `ngModel`** — use event binding + signal read pattern.

---

### `TerraformingConditionsComponent`

**Purpose**: Shows the current and projected end-of-phase physical conditions (temperature, pressure, ocean%, composition).

**Computed**:
```ts
currentConditions = computed(() =>
  this.terraformingService.getConditions(this.planetId(), this.gameState.gameYear())
);
```

Display each condition as a labelled row. If a `19-3` conditions block already exists in the planet panel, coordinate with it (this component may just be that block relocated/reused). Check the planet panel for an existing conditions section before creating a new one.

---

## Venus cloud-settlement note

Cloud settlements are an always-available option (up to 5). The buoyancy decision (ground vs active-lift) fires as a phase event during Phase 2 — this is handled by the phase-event dialog (22-3) when the `venus_evt_cloud_settlement_buoyancy` event is pending. The terraforming panel does not need a separate UI for it.

---

## Planet panel integration

Add "Terraforming" as a tab in `planet-panel.component.html` for Mars and Venus (not Mercury, not Earth's main panel — Earth restoration is research-track only). Tab shows on planets where `gameState.planets()[planetId].unlocked` is true and `planetId !== 'mercury'`.

Import all new components into `PlanetPanelComponent`'s `imports` array.

---

## SCSS / design tokens

- Use `var(--color-warn)` for irreversibility warnings, `var(--color-bad)` for cost-unaffordable
- Naturalist tag: `var(--color-good)` accent; Architect tag: `var(--color-accent)` (or existing tag tokens)
- Phase tracker: current phase card uses `var(--bg-elevated)`, future phases `var(--bg-surface)` with `opacity: 0.5`
- Progress bar height: 6px; match existing `ProgressBarComponent` variant defaults
- All transitions via tokens — never hardcoded durations

---

## Assets (placeholders)

If choice/boost icons are referenced by the UI, generate placeholder SVGs:
- Path pattern: `public/assets/ai/svg/terraforming/{choiceId}.svg`
- Size: 32×32px, simple shape + letter/symbol
- Use `create-placeholder-svg` skill

---

## Out of scope

- Phase-event countdown dialog (22-3)
- Culture event content (22-4)
- Bio composer (22-5)
- Any service logic — components call `TerraformingService` methods only
