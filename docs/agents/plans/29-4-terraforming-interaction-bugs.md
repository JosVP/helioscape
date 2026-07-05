# Plan: 29-4 — Terraforming Interaction Bugs

**Block**: 29-4 | **Agent**: developer
**Depends on**: 26-1 (phase gating), 26-3 (modal hardening with pauseFor)
**Priority**: HIGH — Mars subphase event locks the player out completely; multiple UI bugs

---

## Bugs covered

| # | Finding | Severity |
|---|---|---|
| A | Mars subphase event pauses game but player cannot interact with ANYTHING | CRITICAL |
| B | Venus choice (Wild/Europa) does nothing for terraforming progression | HIGH |
| C | "Ongoing Infrastructure" shows all options including locked/unavailable ones | MEDIUM |
| D | "Moon Extraction Rate" visible even when no moon is in Mars orbit | MEDIUM |
| E | When game is paused for subphase, also hide the "XX yr remaining" progress bar | MEDIUM |

---

## Bug A — Mars subphase: game pauses but interaction is broken

### Root cause
`GameStateService.interactionLocked` is computed as:
```ts
readonly interactionLocked = computed<boolean>(() => this._isPaused());
```

`TerraformingPhaseEventComponent.isLocked` reads `this.gameState.interactionLocked()`.
The response buttons are disabled with `[disabled]="isLocked() || ..."`.

So: game pauses (via `pauseFor('phase-event')`) → `isPaused = true` → `interactionLocked = true` → ALL buttons disabled. The player cannot interact with the very modal that caused the pause.

### Fix

**File**: `src/app/core/services/game-state.service.ts`

`interactionLocked` must NOT equal `isPaused`. It should be an independent signal used only
to prevent double-clicks during animations. Change the computed to a writable signal:

**Find:**
```ts
readonly interactionLocked = computed<boolean>(() => this._isPaused());
```

**Change to:**
```ts
private readonly _interactionLocked = signal(false);
readonly interactionLocked: Signal<boolean> = this._interactionLocked.asReadonly();

setInteractionLocked(locked: boolean): void {
  this._interactionLocked.set(locked);
}
```

Any existing caller that expected `interactionLocked` to mirror `isPaused` will need updating.
Search for `interactionLocked()` calls in templates and components — if any component used this
to prevent interaction during pause (other than the phase event modal), replace those checks
with `isPaused()` directly.

### Verify the fix
After this change: game pauses when subphase event fires, but buttons in
`TerraformingPhaseEventComponent` are no longer disabled by the pause.

---

## Bug B — Venus choice does nothing for terraforming progression

### Root cause
`commitVenusOpeningDecision()` in `TerraformingService` sets `venusOpeningDecision` and calls
`setTerraformingPhase()`, which records the `phaseStartYear`. However, the phase start is set
to `currentPhaseId` = `venus_opening_decision` — the same phase that just completed. The
`advancePhase()` call is missing.

Looking at the code:
```ts
const updatedTf = this.gameState.terraforming()['venus'];
if (updatedTf) {
  this.gameState.setTerraformingPhase(
    'venus',
    updatedTf.currentPhaseId,   // <-- stays on the opening decision phase!
    year,
    updatedTf.effectivePhaseDuration,
  );
}
```

After setting `venusOpeningDecision`, the code should call `advancePhase('venus', year)`, NOT
re-set the current phase.

### Fix

**File**: `src/app/core/systems/terraforming.service.ts`

In `commitVenusOpeningDecision()`, find this block at the end of both branches:
```ts
    const updatedTf = this.gameState.terraforming()['venus'];
    if (updatedTf) {
      this.gameState.setTerraformingPhase(
        'venus',
        updatedTf.currentPhaseId,
        year,
        updatedTf.effectivePhaseDuration,
      );
    }
```

Replace with:
```ts
    // Decision committed — advance past the opening decision phase to Phase 1.
    this.advancePhase('venus', year);
```

This calls the existing `advancePhase()` which correctly marks `venus_opening_decision` as
complete, finds the next phase in sequence, and initialises it.

---

## Bug C — Ongoing Infrastructure shows locked options

### Root cause
`alwaysAvailableVMs()` in `TerraformingBoostPanelComponent` maps ALL items from
`planetData.alwaysAvailable` — including those with a non-null `lockedReason`.
The template renders them in a disabled state.

### Fix

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts`

Change `alwaysAvailableVMs` to filter out locked items:
```ts
readonly alwaysAvailableVMs = computed((): AlwaysAvailableVM[] => {
  // ... existing setup code ...
  return planetData.alwaysAvailable
    .map((option) => { ... }) // existing mapping
    .filter((vm) => vm.lockedReason === null); // <-- ADD THIS LINE
});
```

The section header already has `@if (hasAlwaysAvailable())` so it will disappear completely
when no items are available — no further template change needed.

---

## Bug D — Moon Extraction Rate visible without moon in orbit

### Root cause
The Moon Extraction Rate slider/control appears regardless of whether a watery moon has been
committed to Mars orbit. The check needs to gate on the terraforming state flag that is set
when a moon is captured (see plan 29-5 for the moon capture phase).

For now (before 29-5 is implemented), add a placeholder gate using the cross-planet flag:

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts`

Add a computed:
```ts
readonly moonInMarsOrbit = computed(() => {
  const allTf = this.gameState.terraforming();
  const flags = Object.values(allTf).flatMap((t) => t.crossPlanetFlagsSet);
  return flags.includes('moon_captured_mars_orbit');
});
```

In the template (`terraforming-boost-panel.component.html`), find the Moon/Asteroid Extraction
Rate section and wrap it:
```html
@if (moonInMarsOrbit()) {
  <!-- Moon Extraction Rate slider/button group -->
}
```

**Note**: The `moon_captured_mars_orbit` flag is set by the moon capture phase (plan 29-5). Until 29-5 is complete, this control will simply never appear — which is correct behaviour.

---

## Bug E — Hide progress bar when game is paused for subphase

### Root cause
The "XX yr remaining" progress bar in `TerraformingPanelComponent` continues to show (even if
it cannot advance) when the game is paused for a subphase event.

### Fix

**File**: `src/app/features/planet-panel/terraforming/terraforming-panel.component.ts`

Add a computed:
```ts
readonly showProgressBar = computed(() => {
  const tf = this.tf();
  const paused = this.gameState.isPaused();
  if (!tf) return false;
  if (paused && tf.pendingPhaseEvent !== null) return false;
  return true;
});
```

**File**: `src/app/features/planet-panel/terraforming/terraforming-panel.component.html`

Find the progress bar element and wrap with `@if (showProgressBar())`.

---

## Verification checklist

1. Trigger a Mars subphase event. **Expected**: game pauses, modal appears, buttons are NOT disabled. Player can click a response. Game resumes.
2. Commit Venus Opening Decision (Wild). **Expected**: Venus terraforming immediately advances to Phase 1 — the opening decision phase disappears from the panel and the Phase 1 content shows.
3. Commit Europa Impact. **Expected**: same — Venus advances to Phase 1 (with extended duration for the impact heat).
4. Open Mars terraforming panel with no Ongoing Infrastructure available. **Expected**: the "Ongoing Infrastructure" section is completely hidden (no disabled cards).
5. Open Mars terraforming panel. No moon captured. **Expected**: Moon Extraction Rate control is NOT visible.
6. Trigger a subphase event on any planet (pause game). Open the planet panel. **Expected**: the "XX yr remaining" progress bar is hidden while game is paused for that event.
7. `ng build` — zero TypeScript errors.
