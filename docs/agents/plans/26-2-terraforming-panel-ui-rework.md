# Plan: 26-2 — Terraforming Panel UI Rework

**Block**: 26-2 | **Agent**: developer + ui-ux-specialist
**Depends on**: 26-1 (phase gating correct first)
**Priority**: HIGH — wrong UX shape found in playtest

---

## What is broken

### Problem A — Research and Bio Phases tabs on Mars / Venus

Current `planet-panel.component.html` shows ALL planets in the same tab layout:
"Research", "Bio Phases", "Overview", "Terraforming". Venus and Mars should NOT have Research
or Bio Phases tabs. Those tabs only apply to Earth.

Looking at `planet-panel.component.ts`:

```ts
readonly isConditionsOnly = computed(() => this.planetId() === 'earth');
readonly showTerraformingTab = computed(() =>
  ['mars', 'venus'].includes(this.planetId() ?? '') && this.planet() !== null,
);
```

The `@else` branch in the template (for non-Earth planets) still renders all 4 tabs.
The Research and Bio Phases tabs must not appear for Mars/Venus.

### Problem B — Planet panel uses tabs for Mars/Venus at all

The GDD intent is: for Mars/Venus, show Overview content directly (not behind a tab), and show
Terraforming content directly below it on the same scroll. No tab switching needed.

### Problem C — Terraforming section shows all paths simultaneously

`terraforming-panel.component.html` shows `<app-terraforming-choice-panel>` unconditionally
(after the Venus opening decision check). This means all choices for the current phase are shown
even when no choice is pending and the phase is just running. The section should only show
relevant content based on current phase state.

### Problem D — "Build" button under Dyson Shade Allocation doesn't navigate to Mercury

The boost panel has a "Build" CTA. It currently does nothing (or calls an unwired method).

---

## Files to change

| File | What changes |
|---|---|
| `src/app/features/planet-panel/planet-panel.component.ts` | Add `isMarsOrVenus` computed; set default tab to `'overview'` for Mars/Venus |
| `src/app/features/planet-panel/planet-panel.component.html` | Replace `@else` with two branches: tabless for Mars/Venus; tabbed for others |
| `src/app/features/planet-panel/terraforming/terraforming-panel.component.ts` | Add `hasActiveChoice`, `phaseIsRunning` computeds |
| `src/app/features/planet-panel/terraforming/terraforming-panel.component.html` | Guard sections; hide choice panel when no pending choice |
| `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts` | Wire "Build" button to navigate to Mercury |

---

## Change 1 — `planet-panel.component.ts`

Add these two new computed signals after the existing `showTerraformingTab` computed:

```ts
/** True for Mars and Venus — these use a tabless inline layout. */
readonly isMarsOrVenus = computed(() =>
  ['mars', 'venus'].includes(this.planetId() ?? '') && this.planet() !== null,
);
```

---

## Change 2 — `planet-panel.component.html`

Find the `@else` block (the tabbed layout). Currently it renders ALL four tabs unconditionally:

```html
  } @else {
    <nav class="planet-panel__tabs" ...>
      <button id="tab-research" ...>Research</button>
      <button id="tab-bio-phases" ...>Bio Phases</button>
      <button id="tab-overview" ...>Overview</button>
      @if (showTerraformingTab()) { ... }
    </nav>

    <div class="planet-panel__content" ...>
      @switch (activeTab()) {
        @case ('research') { <app-research [planetId]="id" /> }
        @case ('bio-phases') { <app-bio-phase [planetId]="id" /> }
        @case ('overview') { <app-planet-overview [planetId]="id" /> }
        @case ('terraforming') { <app-terraforming-panel [planetId]="id" /> }
      }
    </div>
  }
```

Replace the entire `@else` block with:

```html
  } @else if (isMarsOrVenus()) {
    <!-- Mars / Venus: no tabs — inline scroll layout -->
    <div class="planet-panel__content planet-panel__content--inline">
      <app-planet-overview [planetId]="id" />
      <app-terraforming-panel [planetId]="id" />
    </div>
  } @else {
    <!-- All other planets (Moon etc): keep full tab layout but without Terraforming -->
    <nav
      class="planet-panel__tabs"
      role="tablist"
      aria-label="Planet sections"
      [style.--planet-accent]="'var(--color-' + id + ', var(--color-accent))'"
    >
      <button
        id="tab-research"
        role="tab"
        [attr.aria-selected]="activeTab() === 'research'"
        [attr.aria-controls]="'tabpanel-' + id"
        [class.is-active]="activeTab() === 'research'"
        (click)="setTab('research')"
      >Research</button>

      <button
        id="tab-bio-phases"
        role="tab"
        [attr.aria-selected]="activeTab() === 'bio-phases'"
        [attr.aria-controls]="'tabpanel-' + id"
        [class.is-active]="activeTab() === 'bio-phases'"
        (click)="setTab('bio-phases')"
      >Bio Phases</button>

      <button
        id="tab-overview"
        role="tab"
        [attr.aria-selected]="activeTab() === 'overview'"
        [attr.aria-controls]="'tabpanel-' + id"
        [class.is-active]="activeTab() === 'overview'"
        (click)="setTab('overview')"
      >Overview</button>
    </nav>

    <div
      class="planet-panel__content"
      role="tabpanel"
      [id]="'tabpanel-' + id"
      [attr.aria-labelledby]="activeTabId()"
    >
      @switch (activeTab()) {
        @case ('research') {
          <app-research [planetId]="id" />
        }
        @case ('bio-phases') {
          <app-bio-phase [planetId]="id" />
        }
        @case ('overview') {
          <app-planet-overview [planetId]="id" />
        }
      }
    </div>
  }
```

Also add this SCSS class to `planet-panel.component.scss` for the inline layout:

```scss
.planet-panel__content--inline {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md, 16px);
  overflow-y: auto;
}
```

---

## Change 3 — `terraforming-panel.component.ts`

Add three new computed signals after the existing `openingDecisionPending` computed.
They depend only on `terraformingState()` which already exists:

```ts
/**
 * True when a phase event is waiting for the player to choose a response.
 * The event dialog (TerraformingPhaseEventComponent) renders separately above
 * the panel, so the panel itself only needs to know whether to hide its choices.
 */
readonly hasPendingPhaseEvent = computed(
  () => this.terraformingState()?.pendingPhaseEvent !== null &&
        this.terraformingState()?.pendingPhaseEvent !== undefined,
);

/**
 * True when the current phase has at least one player-committed choice,
 * meaning the phase clock is running.
 */
readonly phaseIsRunning = computed(() => {
  const tf = this.terraformingState();
  if (!tf) return false;
  try {
    const phaseData = this.data.getTerraformingPlanet(
      this.planetId() as TerraformingPlanetId,
    ).phases.find((p) => p.id === tf.currentPhaseId);
    if (!phaseData || phaseData.choices.length === 0) return true; // no-choice phase
    return phaseData.choices.some((c) => tf.activeChoiceIds.includes(c.id));
  } catch {
    return false;
  }
});

/**
 * True when there are choices to display AND the phase has not been started yet.
 * This is the "player needs to pick a starting path" state.
 */
readonly awaitingFirstChoice = computed(() => {
  const tf = this.terraformingState();
  if (!tf) return false;
  try {
    const phaseData = this.data.getTerraformingPlanet(
      this.planetId() as TerraformingPlanetId,
    ).phases.find((p) => p.id === tf.currentPhaseId);
    if (!phaseData || phaseData.choices.length === 0) return false;
    return !phaseData.choices.some((c) => tf.activeChoiceIds.includes(c.id));
  } catch {
    return false;
  }
});
```

---

## Change 4 — `terraforming-panel.component.html`

Current template (the `@else` branch after `openingDecisionPending`):

```html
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

Replace with:

```html
} @else {
  <!-- Phase tracker always visible once the opening decision is made -->
  <app-terraforming-phase-tracker [planetId]="planetId()" />

  @if (awaitingFirstChoice()) {
    <!-- Player must commit a choice before the phase clock starts -->
    <section class="terraforming-panel__start-prompt">
      <p class="terraforming-panel__start-text">
        Choose a terraforming approach to begin this phase.
      </p>
      <app-terraforming-choice-panel [planetId]="planetId()" />
    </section>
  } @else if (phaseIsRunning()) {
    <!-- Phase is running — show boost controls, sliders, conditions -->
    <app-terraforming-boost-panel [planetId]="planetId()" />
    @for (slider of sliders(); track slider.id) {
      <app-terraforming-slider [slider]="slider" [planetId]="planetId()" />
    }
    <app-terraforming-conditions [planetId]="planetId()" />
  }
  <!-- The TerraformingPhaseEventComponent renders in game-shell above the panel -->
}
```

The phase event dialog (`TerraformingPhaseEventComponent`) is mounted in `game-shell.component.html`
and floats above the planet panel — it does NOT need to be rendered inside the panel.

---

## Change 5 — Wire "Build" button in the boost panel to navigate to Mercury

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts`

Inject `EventBusService` and add a `goToMercury()` method:

```ts
// Add to imports
import { EventBusService } from '@app/core/services/event-bus.service';

// Add to class body
private readonly eventBus = inject(EventBusService);

goToMercury(): void {
  this.eventBus.mercuryRequested$.next();
}
```

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.html`

Find the "Build" button (likely has text "Build" or "Go to Mercury"). Add a `(click)` handler:

```html
<button type="button" class="boost-panel__build-btn" (click)="goToMercury()">
  Build on Mercury
</button>
```

> **Note**: If `mercuryRequested$` doesn't exist on `EventBusService`, add it:
> In `src/app/core/services/event-bus.service.ts`, add:
> `readonly mercuryRequested$ = new Subject<void>();`
> Then in `game-shell.component.ts` subscribe to it and set `activeView` to `'mercury'`.

---

## Change 6 — Remove `showTerraformingTab` computed (no longer needed)

In `planet-panel.component.ts`, remove the now-unused `showTerraformingTab` computed signal.
TypeScript will error if it's referenced anywhere — fix any remaining references by deleting them.

---

## Verification checklist

1. Open Mars → **Expected**: No tabs visible. Overview section shows inline, then Terraforming section below it.
2. Open Earth → **Expected**: Full tab layout still works (Research, Bio Phases, Overview tabs).
3. On Mars Terraforming section, before committing any choice:
   → **Expected**: Only "Choose a terraforming approach" text + choice cards. No boost controls. No sliders.
4. Commit a choice → **Expected**: Choice cards disappear. Boost panel and conditions appear.
5. Click "Build on Mercury" → **Expected**: Mercury view opens.
6. `ng build` — zero TypeScript errors.
