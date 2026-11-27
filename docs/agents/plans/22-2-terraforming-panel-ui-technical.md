# Technical Plan: 22-2 — Terraforming Panel UI

**Block**: 22-2 | **Mode**: lead-developer  
**Depends on**: 22-0 (models in `terraforming.model.ts`, `PlanetTerraformingState`), 22-1 (`TerraformingService` public API)  
**Parallel with**: 22-3  
**Unlocks**: nothing downstream in Block 22

---

## TODO check

No active TODOs in `docs/agents/TODO.md` are unblocked by this block. The `VenusCloudSettlement` TODO remains deferred (cloud-settlement UI is a future block; the always-available section here is the scaffold entry point only).

---

## Architecture fit

```mermaid
graph TD
  GSS[GameStateService<br/>signals: terraforming(), planets(), gameYear()]
  TS[TerraformingService<br/>applyChoice / addBoost / buildAlwaysAvailable<br/>commitVenusOpeningDecision / setSliderValue<br/>getPhaseProgress / getConditions / canAffordChoice]
  DS[DataService<br/>getTerraformingPlanet()]
  PP[PlanetPanelComponent<br/>adds 'terraforming' tab]
  CONT[TerraformingPanelComponent<br/>container, routes venus opening decision]
  TRACKER[TerraformingPhaseTrackerComponent]
  CHOICE[TerraformingChoicePanelComponent]
  BOOST[TerraformingBoostPanelComponent]
  SLIDER[TerraformingSliderComponent]
  COND[TerraformingConditionsComponent]
  VOD[VenusOpeningDecisionComponent]

  GSS --> CONT
  TS --> CONT
  DS --> CONT
  CONT --> TRACKER
  CONT --> CHOICE
  CONT --> BOOST
  CONT --> SLIDER
  CONT --> COND
  CONT --> VOD
  PP --> CONT
```

Signal flow: every component receives `planetId = input.required<string>()`, injects `GameStateService`/`TerraformingService`/`DataService` directly, and derives all values via `computed()`. No component holds mutable state beyond the `showEuropaConfirm` local UI flag in `VenusOpeningDecisionComponent`.

---

## Pre-work: ProgressBarComponent does not exist

`ProgressBarComponent` is referenced in the analysis plan but has **not been built yet** — progress bars are currently inline `role="progressbar"` divs in templates (bio-phase, research, queue-bar). The developer must build it as part of this block, or inline the bar in `TerraformingPhaseTrackerComponent`.

**Decision**: Build `ProgressBarComponent` in `src/app/shared/components/progress-bar/`. It is simple enough to create here and will be reused by 22-5 (bio-ecosystem composer).

---

## Layered breakdown

### Layer 0 — Shared component (prerequisite)

#### `src/app/shared/components/progress-bar/progress-bar.component.ts`

New standalone component. Wrap the bar in a single host element.

```ts
@Component({
  selector: 'app-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
})
export class ProgressBarComponent {
  /** 0–1 fraction. Clamped in template. */
  readonly value = input.required<number>();
  /** 'default' | 'stability' — controls colour variant. */
  readonly variant = input<'default' | 'stability'>('default');
  /** When true, applies the `--transition-tick` rule (1s linear). */
  readonly animated = input<boolean>(false);
}
```

Template: single `<div class="progress-bar__fill">` set via `[style.width.%]="clampedValue()"`.  
SCSS: `width` transition uses `var(--transition-tick)` when `.is-animated`, `none` otherwise. Height 6px, `background: var(--color-accent)`. The `stability` variant shifts colour across `var(--color-bad)` → `var(--color-warn)` → `var(--color-good)` via CSS custom property set from the class.  
Accessibility: host has `role="progressbar"`, `[attr.aria-valuenow]`, `[attr.aria-valuemin]="0"`, `[attr.aria-valuemax]="100"`.

---

### Layer 1 — Feature components

All live under `src/app/features/planet-panel/terraforming/`.

---

#### `terraforming-panel.component.ts` + `.html` + `.scss`

Container. ~80 lines.

```ts
@Component({
  selector: 'app-terraforming-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TerraformingPhaseTrackerComponent,
    TerraformingChoicePanelComponent,
    TerraformingBoostPanelComponent,
    TerraformingSliderComponent,
    TerraformingConditionsComponent,
    VenusOpeningDecisionComponent,
  ],
  templateUrl: './terraforming-panel.component.html',
  styleUrl: './terraforming-panel.component.scss',
})
export class TerraformingPanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();

  readonly terraformingState = computed(() =>
    this.gameState.terraforming()[this.planetId()] ?? null
  );

  readonly isVenus = computed(() => this.planetId() === 'venus');

  readonly openingDecisionPending = computed(() =>
    this.isVenus() &&
    this.terraformingState()?.venusOpeningDecision === null
  );

  /** Sliders for this planet from static data. Empty array for planets with none. */
  readonly sliders = computed(() => {
    try {
      return this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId).sliders;
    } catch {
      return [];
    }
  });
}
```

**Pitfalls**:
- `getTerraformingPlanet` throws on unknown id — wrap in try/catch and return `[]`.
- `terraformingState()` may be `null` while planet is unlocking; guard with `?? null`.

Template follows the analysis spec. The `@else` branch renders all sub-panels in order.

---

#### `terraforming-phase-tracker/terraforming-phase-tracker.component.ts`

```ts
readonly allPhases = computed(() => {
  const tf = this.gameState.terraforming()[this.planetId()];
  if (!tf) return [];
  const planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
  const decision = tf.venusOpeningDecision; // 'wild' | 'europa_impact' | null

  // Collect all phases + openingDecision if present
  const all = [
    ...(planetData.openingDecision ? [planetData.openingDecision] : []),
    ...planetData.phases,
  ];

  // For Venus: filter by pathVariant — show phases with no variant (both paths),
  // or phases whose pathVariant matches the committed decision.
  return all.filter(phase => {
    if (!phase.pathVariant) return true;
    if (this.planetId() !== 'venus') return true;
    if (!decision) return phase.pathVariant === 'default' || !phase.pathVariant;
    return phase.pathVariant === (decision === 'wild' ? 'wild_venus' : 'europa_impact');
  });
});

readonly currentPhaseId = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.currentPhaseId ?? null
);

readonly progress = computed(() =>
  this.terraformingService.getPhaseProgress(this.planetId(), this.gameState.gameYear())
);

// Helper — used in template to determine per-phase status
phaseStatus(phaseId: string): 'completed' | 'current' | 'future' {
  const tf = this.gameState.terraforming()[this.planetId()];
  if (!tf) return 'future';
  if (tf.completedPhaseIds.includes(phaseId)) return 'completed';
  if (tf.currentPhaseId === phaseId) return 'current';
  return 'future';
}
```

**Progress bar**: import and use `ProgressBarComponent`. Pass `[value]="progress()"` and `[animated]="true"` — but only render on the current phase row.

**Template pattern for each phase**:
```html
@for (phase of allPhases(); track phase.id) {
  @let status = phaseStatus(phase.id);
  <div class="phase-tracker__row" [attr.data-status]="status">
    @if (status === 'completed') {
      <span class="phase-tracker__check" aria-hidden="true">✓</span>
    } @else if (status === 'future') {
      <span class="phase-tracker__lock" aria-hidden="true">🔒</span>
    }
    <span class="phase-tracker__name">{{ phase.name }}</span>
    @if (status === 'current') {
      <p class="phase-tracker__desc">{{ phase.narratorDescription }}</p>
      <app-progress-bar [value]="progress()" [animated]="true" />
    }
  </div>
}
```

**Pitfall**: `phaseStatus` is a method, not a computed — this is fine because it reads `terraforming()` signal which is tracked. Do not call it outside `@for` context. Alternatively convert to a `computed` map if perf is a concern, but at ≤10 phases it's fine.

---

#### `terraforming-choice-panel/terraforming-choice-panel.component.ts`

```ts
readonly currentPhaseId = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.currentPhaseId ?? null
);

readonly currentPhaseData = computed(() => {
  const phaseId = this.currentPhaseId();
  if (!phaseId) return null;
  const planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
  return [
    ...(planetData.openingDecision ? [planetData.openingDecision] : []),
    ...planetData.phases,
  ].find(p => p.id === phaseId) ?? null;
});

readonly activeChoiceIds = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.activeChoiceIds ?? []
);

readonly availableChoices = computed(() =>
  (this.currentPhaseData()?.choices ?? []).filter(c =>
    !this.activeChoiceIds().includes(c.id)
  )
);

readonly hasChoices = computed(() => this.availableChoices().length > 0);

canAfford(choiceId: string): boolean {
  return this.terraformingService.canAffordChoice(this.planetId(), choiceId);
}

commit(phaseId: string, choiceId: string): void {
  this.terraformingService.applyChoice(this.planetId(), phaseId, choiceId);
}
```

**Template**: `@if (hasChoices())` guard. Each choice card shows name, description, tag badge, cost (display helper needed — see below), `isIrreversible` warning, `crossPlanetEffects[].description`. Active choices (in `activeChoiceIds()`) render an "Active ✓" badge instead of a Commit button.

**Cost display helper**: create a module-private `formatCost(cost: TerraformingCost): string` pipe or free function that returns a human-readable string like "1200 ore · 30 Dyson%". Keep it as a free function in the component file — no separate pipe needed at this scope.

**Pitfall**: `canAfford` is a method reading a service method that reads signals internally. It will re-run on every CD cycle. This is acceptable for ≤10 choices. If perf becomes an issue, lift to `computed(() => new Set(availableChoices().map(c => c.id).filter(id => canAffordChoice(id))))`.

---

#### `venus-opening-decision/venus-opening-decision.component.ts`

Separate sub-component (not a sub-folder — inline in the `terraforming/` directory).

```ts
readonly showEuropaConfirm = signal(false);

readonly canCommitEuropa = computed(() => {
  // Europa window closes after year 2133
  return this.gameState.gameYear() < 2133;
});

commitWild(): void {
  this.terraformingService.commitVenusOpeningDecision('wild');
}

requestEuropaConfirm(): void {
  this.showEuropaConfirm.set(true);
}

confirmEuropa(): void {
  this.terraformingService.commitVenusOpeningDecision('europa_impact');
  this.showEuropaConfirm.set(false);
}

cancelEuropaConfirm(): void {
  this.showEuropaConfirm.set(false);
}
```

**Template**: two side-by-side cards with a `role="group"` wrapper. Import and use `ConfirmDialogComponent` for the Europa confirm overlay (`@if (showEuropaConfirm())`). `ConfirmDialogComponent` requires `message = input.required<string>()`, `isDestructive = input<boolean>()`, emits `(confirmed)` and `(cancelled)` — wire all four.

**Pitfall**: the `ConfirmDialogComponent`'s `(confirmed)` output fires `void`, so the Europa commit happens in `confirmEuropa()`, not inside the dialog itself.

---

#### `terraforming-boost-panel/terraforming-boost-panel.component.ts`

```ts
readonly currentPhaseId = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.currentPhaseId ?? null
);

readonly activeBoostIds = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.activeBoostIds ?? []
);

readonly activeAlwaysAvailableIds = computed(() =>
  this.gameState.terraforming()[this.planetId()]?.activeAlwaysAvailableIds ?? []
);

readonly currentPhaseBoosts = computed(() => {
  const phaseId = this.currentPhaseId();
  if (!phaseId) return [];
  const planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
  const phase = planetData.phases.find(p => p.id === phaseId);
  return (phase?.boosts ?? []).filter(b => !this.activeBoostIds().includes(b.id));
});

readonly alwaysAvailableOptions = computed(() => {
  const planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
  return planetData.alwaysAvailable;
});

canAffordBoost(cost: TerraformingCost): boolean {
  // Delegate to a private helper comparing cost fields against gameState resources
  // NOTE: TerraformingService.addBoost() already guards affordability — this is UI-only
  // Use the same canAffordCost logic; expose via a dedicated method on TerraformingService
  // or duplicate the resource comparison here. See pitfall note below.
  return true; // TODO: wire when canAffordBoost() is confirmed available on TerraformingService
}

build(boostId: string): void {
  const phaseId = this.currentPhaseId();
  if (!phaseId) return;
  this.terraformingService.addBoost(this.planetId(), phaseId, boostId);
}

buildAlwaysAvailable(optionId: string): void {
  this.terraformingService.buildAlwaysAvailable(this.planetId(), optionId);
}
```

**Pitfall — affordability guard**: `TerraformingService` has `canAffordChoice()` public but not `canAffordBoost()`. The private `canAffordCost()` exists internally. Options:
1. **Add `canAffordBoost(planetId, boostId): boolean` to `TerraformingService`** — preferred, mirrors `canAffordChoice`. Developer should add this method during 22-2 implementation (it is a pure query, no side effects).
2. Alternatively duplicate the resource read in the component — acceptable but less clean.

**Always-available prerequisites**: for each option, derive a human-readable "locked reason" computed from `prerequisitePhaseIds` + `completedPhaseIds` and `prerequisiteChoiceIds` + `activeChoiceIds`. Use a module-private `getAlwaysAvailableLockedReason(option, tf): string | null` function.

**Cloud settlement count**: for the `venus_cloud_settlement` option (repeatable), read `activeAlwaysAvailableIds().filter(id => id === 'venus_cloud_settlement').length` for count, cap display at 5. (Actual max enforcement is in the service.)

---

#### `terraforming-slider/terraforming-slider.component.ts`

```ts
export class TerraformingSliderComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);

  readonly slider = input.required<SliderParam>();
  readonly planetId = input.required<string>();

  readonly currentValue = computed(() =>
    this.gameState.terraforming()[this.planetId()]?.sliderValues[this.slider().id]
    ?? this.slider().defaultValue
  );

  onInput(event: Event): void {
    const value = parseFloat((event.target as HTMLInputElement).value);
    this.terraformingService.setSliderValue(this.planetId(), this.slider().id, value);
  }
}
```

**Template**: 
```html
<label class="slider__label">{{ slider().label }}</label>
<input
  type="range"
  class="slider__input"
  [min]="slider().min"
  [max]="slider().max"
  [step]="slider().step"
  [value]="currentValue()"
  (input)="onInput($event)"
/>
<span class="slider__value">{{ currentValue() }}</span>
<p class="slider__desc">{{ slider().description }}</p>
```

**No `ngModel`** — event binding + signal read is the correct pattern.  
**Pitfall**: `[value]` binding on `<input type="range">` sets the initial position but won't react to programmatic signal changes (e.g., load-from-save) because range inputs don't auto-update via property binding after first render. Workaround: use `[attr.value]` instead — or better, use a template reference + effect to imperatively update `inputRef.value = currentValue()`. The latter is more robust. Use `viewChild()` + a simple `effect()`.

---

#### `terraforming-conditions/terraforming-conditions.component.ts`

```ts
readonly conditions = computed(() =>
  this.terraformingService.getConditions(this.planetId(), this.gameState.gameYear())
);
```

**Integration note**: `PlanetOverviewComponent` (`overview.component.ts`) shows planet runtime state (resources, phase index). It does **not** show `PhysicalConditionTargets` from the terraforming model. No collision — these are distinct data sources. Create the new component independently.

**Template**: labelled rows for each condition field. Format temperature as `{{ conditions()?.temperatureCelsius | number:'1.0-0' }}°C`, pressure as `{{ conditions()?.pressureAtm | number:'1.2-2' }} atm`, etc. Import `DecimalPipe`.

---

### Layer 2 — Planet panel integration

#### `planet-panel.component.ts`

1. Add `'terraforming'` to the `PlanetPanelTab` union type.
2. Add `TerraformingPanelComponent` to `imports`.
3. Remove `isConditionsOnly` from blocking the tab panel for Mars and Venus — these planets should now show the full tab panel including the new Terraforming tab. Currently `isConditionsOnly` short-circuits to `<app-planet-overview>` for `['earth', 'mars', 'venus']`. Change it to `['earth']` only — Mars and Venus get the full tab panel.

**Pitfall**: changing `isConditionsOnly` will expose the existing `research` and `bio-phases` tabs for Mars and Venus. These may have been intentionally hidden. Verify by checking `ResearchComponent` — it must not crash when `planetId` is `'mars'` or `'venus'`. If it does, add a guard in `isConditionsOnly` for non-Earth planets, or add a tab-visibility computed to hide Research/Bio for terraforming planets.

**Safer approach**: keep `isConditionsOnly` as `['earth']` only but add per-tab visibility guards in the template:

```ts
readonly showTerraformingTab = computed(() =>
  ['mars', 'venus'].includes(this.planetId() ?? '') &&
  this.planet() !== null
);
```

Then in the nav:
```html
@if (showTerraformingTab()) {
  <button id="tab-terraforming" role="tab" ...>Terraforming</button>
}
```

And in the switch:
```html
@case ('terraforming') {
  <app-terraforming-panel [planetId]="id" />
}
```

#### `planet-panel.component.html`

Add the Terraforming tab button and `@case ('terraforming')` inside the switch. Mirror the existing tab button pattern exactly (role, aria-selected, aria-controls, class.is-active, click handler).

---

### Layer 3 — SCSS

**`terraforming-panel.component.scss`**: Minimal wrapper — flex column, gap using `var(--space-md)`.

**`terraforming-phase-tracker.component.scss`**:
- Each row: flex row, align-center, gap `var(--space-sm)`, padding `var(--space-sm)`, border-bottom `var(--color-border)`.
- `[data-status="current"]`: `background: var(--color-bg-elevated)`, `border-left: 3px solid var(--color-accent)`.
- `[data-status="completed"]`: `opacity: 0.5`, text `var(--color-text-secondary)`.
- `[data-status="future"]`: `opacity: 0.4`.

**`terraforming-choice-panel.component.scss`**:
- Choice card: `background: var(--color-bg-elevated)`, `border-radius: var(--radius-md)`, `padding: var(--space-md)`, `border: var(--border-subtle)`.
- Tag badge — naturalist: `color: var(--color-tag-naturalist)`, architect: `color: var(--color-tag-architect)`.
- Irreversibility warning: `color: var(--color-warn)`.
- "Commit" button disabled state: `opacity: 0.4`, `cursor: not-allowed`.
- "Active ✓" badge: `color: var(--color-good)`.

**`terraforming-boost-panel.component.scss`**:
- Section headers: `font-size: var(--text-sm)`, `color: var(--color-text-secondary)`, `letter-spacing: 0.05em`, `text-transform: uppercase`, margin-bottom `var(--space-sm)`.
- Locked always-available: `opacity: 0.5`, locked reason text `var(--color-text-secondary)`.

**`terraforming-slider.component.scss`**:
- Range input: `width: 100%`, accent-color `var(--color-accent)`.
- Description text: `font-size: var(--text-xs)`, `color: var(--color-text-secondary)`.

**`terraforming-conditions.component.scss`**:
- Condition rows: flex, justify-between, border-bottom `var(--color-border)`, padding `var(--space-xs) 0`.
- Label: `color: var(--color-text-secondary)`, value: `color: var(--color-text-primary)`.

**`progress-bar.component.scss`**:
```scss
:host {
  display: block;
  width: 100%;
  height: 6px;
  background: var(--color-bg-surface);
  border-radius: var(--radius-sm);
  overflow: hidden;
}
.progress-bar__fill {
  height: 100%;
  background: var(--color-accent);
  transition: none;
}
:host.is-animated .progress-bar__fill {
  transition: var(--transition-tick);
}
:host(.variant-stability) .progress-bar__fill {
  // Derived in component class from value signal → CSS custom property
  background: var(--bar-color, var(--color-accent));
}
```

---

### Layer 4 — Assets

No icons are needed in the current spec — choices/boosts show text labels only. If icons are added later, use the `create-placeholder-svg` skill at `public/assets/ai/svg/terraforming/{id}.svg`, 32×32px.

---

## Out of scope (deferred)

- `canAffordBoost()` on `TerraformingService` — the developer must either add this method or temporarily return `true` and rely on the service's internal guard. Add a TODO comment in the component.
- Phase-event dialog (22-3).
- Bio-ecosystem composer (22-5).
- Culture event content (22-4).
- Any service logic mutation — this block is UI only.
- Cloud-settlement count enforcement beyond the display `/ 5` label.

---

## Milestones

### M1 — Shared `ProgressBarComponent`
- Create `src/app/shared/components/progress-bar/progress-bar.component.{ts,html,scss}`
- Verify: renders correctly in isolation; transitions fire; aria attributes set.

### M2 — Container + phase tracker
- Create `TerraformingPanelComponent` (container routing Venus opening decision).
- Create `TerraformingPhaseTrackerComponent`.
- Wire into planet panel: Terraforming tab visible for Mars/Venus.
- Verify: open Mars panel → Terraforming tab → phase list visible; progress bar animates each tick.

### M3 — Choice panel + Venus opening decision
- Create `TerraformingChoicePanelComponent`.
- Create `VenusOpeningDecisionComponent` (with `ConfirmDialogComponent` wiring).
- Verify: Venus first open shows the two spin cards; Commit flows update state; Wild Venus commits immediately; Europa confirm dialog fires.

### M4 — Boost panel + sliders + conditions
- Create `TerraformingBoostPanelComponent`.
- Create `TerraformingSliderComponent`.
- Create `TerraformingConditionsComponent`.
- Verify: boosts list; slider moves → `setSliderValue()` called; conditions rows show current interpolated values.

### M5 — Styling pass + accessibility
- Apply all SCSS per spec above.
- Verify: tab buttons have correct aria attributes; all interactive buttons have accessible labels; reduced-motion honours `--transition-tick: none`.

---

## Verification checklist

- [ ] `ng build` — zero errors, zero warnings
- [ ] `ng test` (Vitest) — existing tests pass; new spec files for `TerraformingPanelComponent` and `ProgressBarComponent` added and green
- [ ] Terraforming tab appears on Mars panel when Mars is unlocked; absent on Mercury/Earth
- [ ] Terraforming tab appears on Venus panel; Venus opening decision shown when `venusOpeningDecision === null`
- [ ] Phase tracker shows correct completed/current/future states
- [ ] Progress bar animates from tick to tick (1s linear)
- [ ] Choice Commit button disabled when player cannot afford
- [ ] Europa confirm dialog appears; Cancel cancels; Confirm commits
- [ ] Wild Venus commits immediately without dialog
- [ ] Sliders reflect loaded save state correctly (range input positioned at saved value)
- [ ] Conditions readout shows interpolated values; updates each game tick
- [ ] No TS strict-mode errors (`any`, non-null assertions)
- [ ] No inline `styles` or hardcoded colour values in SCSS
- [ ] All `@for` blocks have `track`
